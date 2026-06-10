import os
import sys
import random

# Add the backend dir to path so we can import modules
sys.path.insert(0, os.path.dirname(__file__))

from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

from database import SessionLocal
from models import orders, chat, cart, feedback, feedback_product, inventory, suppliers, user
from models.inventory import Product
from models.suppliers import Supplier

def link_data():
    db = SessionLocal()
    try:
        # 1. Get all suppliers
        suppliers = db.query(Supplier).all()
        print(f"Found {len(suppliers)} suppliers in the database.")

        if not suppliers:
            print("ERROR: No suppliers found! Cannot proceed.")
            return

        # 2. Give every supplier a mock contact email if they are missing one
        updated_email_count = 0
        for s in suppliers:
            if not s.contact_email:
                # Generate a clean email from supplier name
                clean_name = ''.join(c for c in s.name.lower() if c.isalnum())[:20]
                s.contact_email = f"orders@{clean_name}.lk"
                updated_email_count += 1
        
        db.commit()
        print(f"✅ Added mock emails to {updated_email_count} suppliers.")

        # 3. Find all products without a supplier and link them
        unlinked_products = db.query(Product).filter(Product.supplier_id == None).all()
        print(f"Found {len(unlinked_products)} products without a supplier. Linking them...")

        for p in unlinked_products:
            p.supplier_id = random.choice(suppliers).id

        db.commit()
        print(f"✅ Successfully linked {len(unlinked_products)} products to suppliers.")
        print("\nAll done! The AI Agent should now be able to draft purchase orders.")

    except Exception as e:
        db.rollback()
        print(f"ERROR: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    link_data()
