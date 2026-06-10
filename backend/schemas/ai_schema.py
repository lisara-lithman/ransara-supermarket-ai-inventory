from pydantic import BaseModel, Field
from typing import Optional

class LabelDataExtraction(BaseModel):
    batch_number: Optional[str] = Field(None, description="The batch number extracted from the label. Often prefixed with BATCH, B, or LOT. Ignore obvious typos.")
    retail_price: Optional[float] = Field(None, description="The retail price (selling price) or MRP. Example: 380.00. Correct dot-matrix typos like '3B0' to '380.00'.")
    manufacture_date: Optional[str] = Field(None, description="Manufacture date (MFD) in YYYY-MM-DD format if possible. Example: '2023-10-01'.")
    expiry_date: Optional[str] = Field(None, description="Expiry date (EXP or EXD) in YYYY-MM-DD format if possible. Example: '2024-10-01'.")
