import os
import base64
from fastapi import APIRouter, UploadFile, File, HTTPException
from openai import OpenAI
from schemas.ai_schema import LabelDataExtraction

router = APIRouter(
    prefix="/ai",
    tags=["AI Smart Scanner"]
)

# Optional: initialize client lazily or handle missing key gracefully
client = None
def get_openai_client():
    global client
    if not client:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not configured in .env")
        client = OpenAI(api_key=api_key)
    return client

@router.post("/scan-label", response_model=LabelDataExtraction)
async def scan_label(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File provided is not an image.")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    base64_image = base64.b64encode(content).decode("utf-8")
    
    openai_client = get_openai_client()

    system_prompt = (
        "You are an expert data extractor for Sri Lankan supermarket labels. "
        "Extract the Price (retail price), Manufacture Date (MFD), Expiry Date (EXD or EXP), and Batch Number. "
        "Pay attention to dot-matrix fonts. Correct obvious typos (e.g., '3B0' is '380.00'). "
        "Return dates in YYYY-MM-DD format if possible. "
        "If a value is missing or unreadable, return null."
    )

    try:
        completion = openai_client.beta.chat.completions.parse(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": "Extract details from this product label:"},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{file.content_type};base64,{base64_image}"
                            }
                        }
                    ]
                }
            ],
            response_format=LabelDataExtraction,
            temperature=0.0
        )
        
        extracted_data = completion.choices[0].message.parsed
        if not extracted_data:
            raise HTTPException(status_code=500, detail="AI failed to return structured data.")
            
        return extracted_data

    except Exception as e:
        print(f"Error in scan-label: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process image with AI: {str(e)}")
