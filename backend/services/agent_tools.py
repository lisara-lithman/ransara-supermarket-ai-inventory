from sqlalchemy.orm import Session
from models.inventory import Product, StockBatch
from models.suppliers import Supplier
import json

def get_low_stock_products_db(db: Session):
    """
    Queries the database for products that have a total stock equal to or less than
    their low_stock_threshold.
    """
    products = db.query(Product).all()
    low_stock_items = []
    
    for p in products:
        # Sum the quantities from all active batches
        total_stock = sum(batch.current_quantity for batch in p.batches)
        
        if total_stock <= p.low_stock_threshold:
            low_stock_items.append({
                "product_id": p.id,
                "product_name": p.product_name,
                "total_stock": total_stock,
                "threshold": p.low_stock_threshold,
                "supplier_id": p.supplier_id
            })
            
            if len(low_stock_items) >= 10:
                break
                
            
    return json.dumps(low_stock_items)

def get_supplier_details_db(db: Session, supplier_id: int):
    """
    Queries the database to get contact information for a specific supplier.
    """
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        return json.dumps({"error": "Supplier not found"})
        
    return json.dumps({
        "supplier_id": supplier.id,
        "name": supplier.name,
        "contact_email": supplier.contact_email,
        "contact_phone": supplier.contact_phone,
        "contact_person": supplier.contact_person
    })

def draft_purchase_order_action(product_name: str, quantity: float, supplier_name: str, supplier_email: str):
    """
    A simulated action tool that represents drafting an email to a supplier.
    """
    # In a real app, you might save this draft to a DB or send it via SendGrid
    return json.dumps({
        "status": "success",
        "message": f"Drafted purchase order for {quantity} units of {product_name} to {supplier_name} at {supplier_email}."
    })

# --- JSON Schemas for OpenAI Tool Calling ---
# We pass these to OpenAI so it knows exactly what functions it can call.

TOOLS_SCHEMA = [
    {
        "type": "function",
        "function": {
            "name": "get_low_stock_products",
            "description": "Get a list of all products that currently have low stock. Returns product ID, name, current stock, threshold, and supplier ID. Always call this first.",
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_supplier_details",
            "description": "Get the contact details (email, phone, name) for a specific supplier by their ID.",
            "parameters": {
                "type": "object",
                "properties": {
                    "supplier_id": {
                        "type": "integer",
                        "description": "The ID of the supplier you need details for."
                    }
                },
                "required": ["supplier_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "draft_purchase_order",
            "description": "Draft a purchase order email to a supplier for a low stock product.",
            "parameters": {
                "type": "object",
                "properties": {
                    "product_name": {
                        "type": "string",
                        "description": "The name of the product to reorder."
                    },
                    "quantity": {
                        "type": "number",
                        "description": "The amount to reorder."
                    },
                    "supplier_name": {
                        "type": "string",
                        "description": "The name of the supplier."
                    },
                    "supplier_email": {
                        "type": "string",
                        "description": "The email address of the supplier."
                    }
                },
                "required": ["product_name", "quantity", "supplier_name", "supplier_email"]
            }
        }
    }
]
