import os
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from openai import OpenAI
from database import get_db

from services.agent_tools import (
    get_low_stock_products_db,
    get_supplier_details_db,
    draft_purchase_order_action,
    TOOLS_SCHEMA
)

router = APIRouter(
    prefix="/ai-agent",
    tags=["AI Reorder Agent"]
)

# Initialize OpenAI client lazily
client = None
def get_openai_client():
    global client
    if not client:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="OPENAI_API_KEY not configured.")
        client = OpenAI(api_key=api_key)
    return client

SYSTEM_PROMPT = """You are an expert Inventory Reorder AI Agent for a supermarket.
Your job is to check for low stock and help the human manager.

Follow these steps exactly:
1. Always call `get_low_stock_products` first.
2. For every product returned, look at its `supplier_id`.
3. If `supplier_id` is NOT null, call `get_supplier_details` to get their email.
4. Once you have the email, call `draft_purchase_order` to draft a reorder email. Assume a reorder quantity of (threshold - current_stock) + 20.
5. If a product has a `supplier_id` of null or no supplier, DO NOT attempt to get details or draft an order. Instead, flag it.
6. Once you have finished looping through all items, return a final Markdown report.

Your final report MUST have two sections:
### ✅ Drafted Purchase Orders
(List what you drafted here)

### ⚠️ Missing Supplier Data (Action Required)
(List products that are low stock but have no supplier assigned, reminding the manager to fix them)
"""

@router.post("/run-reorder")
def run_reorder_agent(db: Session = Depends(get_db)):
    openai_client = get_openai_client()
    
    # Initialize the conversation history
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": "Please run the inventory reorder check now."}
    ]
    
    print("[Agent] Starting ReAct Loop...")
    max_loops = 10  # Safety mechanism to prevent infinite loops
    loop_count = 0
    
    while loop_count < max_loops:
        loop_count += 1
        print(f"[Agent] Loop {loop_count}...")
        
        # 1. Ask the AI
        response = openai_client.chat.completions.create(
            model="gpt-4o-mini",  # Using a fast, cheap model
            messages=messages,
            tools=TOOLS_SCHEMA,
            tool_choice="auto"
        )
        
        response_message = response.choices[0].message
        
        # We must append the AI's message exactly as is (it may contain tool_calls)
        messages.append(response_message)
        
        # 2. Check if AI wants to call a tool
        if response_message.tool_calls:
            for tool_call in response_message.tool_calls:
                function_name = tool_call.function.name
                arguments = json.loads(tool_call.function.arguments)
                
                print(f"  -> AI decided to call: {function_name} with args: {arguments}")
                
                # Execute the matched python function
                if function_name == "get_low_stock_products":
                    result = get_low_stock_products_db(db)
                elif function_name == "get_supplier_details":
                    result = get_supplier_details_db(db, arguments.get("supplier_id"))
                elif function_name == "draft_purchase_order":
                    result = draft_purchase_order_action(
                        arguments.get("product_name"),
                        arguments.get("quantity"),
                        arguments.get("supplier_name"),
                        arguments.get("supplier_email")
                    )
                else:
                    result = json.dumps({"error": f"Unknown tool {function_name}"})
                
                # 3. Send the result BACK to the AI
                messages.append({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "name": function_name,
                    "content": result
                })
                
            # The while loop will continue back to the top and send these new tool results to the AI.
        
        else:
            # If the AI did NOT call a tool, it means it gave us the final text answer!
            print("[Agent] Finished thinking. Returning final report.")
            return {"status": "success", "report": response_message.content}
            
    # If we hit max loops
    return {"status": "error", "message": "Agent hit maximum allowed loops without finishing."}
