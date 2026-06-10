import os
from dotenv import load_dotenv

# Try to load .env from the parent directory
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

from sqlalchemy.orm import Session
from database import SessionLocal, engine, Base
from models import orders, chat, cart, feedback, feedback_product, inventory, suppliers, user
from models.inventory import Product, Category, StockBatch, product_category_association
from models.suppliers import Supplier
import random
from datetime import datetime, timedelta

def generate_mock_data():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    print("Generating mock data...")

    # 1. Create Suppliers
    suppliers_data = [
        {"name": "Fresh Farms Inc.", "contact_email": "contact@freshfarms.com", "contact_phone": "555-0101", "contact_person": "John Doe"},
        {"name": "Global Groceries LLC", "contact_email": "sales@globalgroceries.com", "contact_phone": "555-0202", "contact_person": "Jane Smith"},
        {"name": "Dairy Delight Co.", "contact_email": "orders@dairydelight.com", "contact_phone": "555-0303", "contact_person": "Mike Johnson"},
        {"name": "SnackMasters", "contact_email": "info@snackmasters.com", "contact_phone": "555-0404", "contact_person": "Emily Davis"}
    ]

    supplier_objs = []
    for s_data in suppliers_data:
        supplier = db.query(Supplier).filter(Supplier.name == s_data["name"]).first()
        if not supplier:
            supplier = Supplier(**s_data)
            db.add(supplier)
            db.commit()
            db.refresh(supplier)
        supplier_objs.append(supplier)

    print(f"Created/Found {len(supplier_objs)} suppliers.")

    # 2. Create Categories
    categories_data = [
        {"name": "Produce", "description": "Fresh fruits and vegetables"},
        {"name": "Dairy", "description": "Milk, cheese, and yogurt"},
        {"name": "Pantry", "description": "Canned goods, pasta, and staples"},
        {"name": "Snacks", "description": "Chips, cookies, and candy"}
    ]

    category_objs = []
    for c_data in categories_data:
        category = db.query(Category).filter(Category.name == c_data["name"]).first()
        if not category:
            category = Category(**c_data)
            db.add(category)
            db.commit()
            db.refresh(category)
        category_objs.append(category)

    print(f"Created/Found {len(category_objs)} categories.")

    # 3. Create Products
    products_data = [
        {"product_name": "Organic Bananas", "sku": "PROD-BAN-001", "description": "Fresh organic bananas", "unit_of_measure": "kg", "low_stock_threshold": 15.0, "category_idx": 0, "supplier_idx": 0},
        {"product_name": "Whole Milk 1L", "sku": "DAIRY-MILK-001", "description": "Fresh whole milk", "unit_of_measure": "L", "low_stock_threshold": 20.0, "category_idx": 1, "supplier_idx": 2},
        {"product_name": "Canned Black Beans", "sku": "PAN-BEAN-001", "description": "Organic black beans", "unit_of_measure": "cans", "low_stock_threshold": 30.0, "category_idx": 2, "supplier_idx": 1},
        {"product_name": "Potato Chips", "sku": "SNA-CHIP-001", "description": "Classic salted potato chips", "unit_of_measure": "bags", "low_stock_threshold": 10.0, "category_idx": 3, "supplier_idx": 3},
        {"product_name": "Cheddar Cheese 500g", "sku": "DAIRY-CHE-001", "description": "Aged cheddar block", "unit_of_measure": "units", "low_stock_threshold": 10.0, "category_idx": 1, "supplier_idx": 2},
        {"product_name": "Apples (Gala)", "sku": "PROD-APP-001", "description": "Crisp sweet apples", "unit_of_measure": "kg", "low_stock_threshold": 20.0, "category_idx": 0, "supplier_idx": 0},
        {"product_name": "Spaghetti Pasta 500g", "sku": "PAN-PAS-001", "description": "Durum wheat pasta", "unit_of_measure": "units", "low_stock_threshold": 25.0, "category_idx": 2, "supplier_idx": 1},
        {"product_name": "Chocolate Chip Cookies", "sku": "SNA-COO-001", "description": "Delicious baked cookies", "unit_of_measure": "boxes", "low_stock_threshold": 15.0, "category_idx": 3, "supplier_idx": 3},
    ]

    product_objs = []
    for p_data in products_data:
        product = db.query(Product).filter(Product.sku == p_data["sku"]).first()
        if not product:
            product = Product(
                product_name=p_data["product_name"],
                sku=p_data["sku"],
                description=p_data["description"],
                unit_of_measure=p_data["unit_of_measure"],
                low_stock_threshold=p_data["low_stock_threshold"],
                supplier_id=supplier_objs[p_data["supplier_idx"]].id
            )
            # Add category
            product.categories.append(category_objs[p_data["category_idx"]])
            db.add(product)
            db.commit()
            db.refresh(product)
        product_objs.append(product)

    print(f"Created/Found {len(product_objs)} products.")

    # 4. Create Stock Batches (to give them actual stock amounts)
    for i, product in enumerate(product_objs):
        # Create 1-2 batches per product
        num_batches = random.randint(1, 2)
        for b in range(num_batches):
            batch_num = f"BATCH-{product.sku}-{b+1}"
            batch = db.query(StockBatch).filter(StockBatch.batch_number == batch_num).first()
            if not batch:
                qty = random.uniform(5.0, 50.0)
                buying_price = random.uniform(1.0, 10.0)
                retail_price = buying_price * 1.5
                
                # Mock dates
                mfg_date = datetime.now() - timedelta(days=random.randint(10, 100))
                exp_date = datetime.now() + timedelta(days=random.randint(10, 365))
                
                batch = StockBatch(
                    product_id=product.id,
                    batch_number=batch_num,
                    current_quantity=qty,
                    buying_price=buying_price,
                    retail_price=retail_price,
                    manufacture_date=mfg_date,
                    expiry_date=exp_date
                )
                db.add(batch)
                db.commit()
    
    print("Mock stock batches created successfully.")
    print("Done!")
    db.close()

if __name__ == "__main__":
    generate_mock_data()
