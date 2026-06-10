# 🛒 Ransara Supermarket — AI & ML Grocery Management System

> **Module:** IT2021 — Artificial Intelligence and Machine Learning Project Module  
> **Group:** 04 | **Academic Year:** 2024/2025  
> **Stack:** React · FastAPI · PostgreSQL · Docker · OpenAI GPT-4o

A full-stack, AI-integrated supermarket management platform that automates inventory control, sales forecasting, customer support, delivery routing, and checkout — all powered by modern Machine Learning and Large Language Model (LLM) techniques.

---

## 👥 Group Members

| Student ID | Name |
|:---|:---|
| IT24101075 | Lithman P.V.L. |
| IT24102811 | Jayasinghe P.K.A. |
| IT24103194 | Perera T.G.R.N. |
| IT24100163 | Ransara A.P.R. |
| IT24101219 | Piyarathna S.G.D.V. |
| IT24101445 | Munasinghe N.A.A.A. |

---

## 🚀 Tech Stack

| Layer | Technology |
|:---|:---|
| **Frontend** | React 18 (Vite), JavaScript, CSS |
| **Backend** | FastAPI (Python 3.11), SQLAlchemy ORM, Uvicorn |
| **Database** | PostgreSQL 15 |
| **AI / ML** | OpenAI GPT-4o Vision, GPT-4o-mini (ReAct Agent) |
| **Containerisation** | Docker, Docker Compose |
| **Web Server** | Nginx (reverse proxy) |

---

## ⚙️ How to Run Locally

### Prerequisites
- Docker & Docker Compose installed
- An OpenAI API Key

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/lisara-lithman/ransara-supermarket-ai-inventory.git
   cd ransara-supermarket-ai-inventory
   ```

2. **Create your environment file**  
   Copy `.env.example` to `.env` inside the `backend/` directory and fill in your credentials:
   ```env
   OPENAI_API_KEY=your_openai_key_here
   DATABASE_URL=postgresql://user:password@db:5432/grocery_db
   SECRET_KEY=your_secret_key
   ```

3. **Start the application**
   ```bash
   docker compose up --build
   ```

4. **Access the app**
   - Frontend → `http://localhost:5173`
   - Backend API Docs → `http://localhost:8000/docs`

---

## 🧑‍💻 My Contributions — Lithman P.V.L. (IT24101075)

> **Module Owned:** Inventory Management System + AI Features  
> **Role:** Full-Stack Developer — Backend APIs, Frontend UI, AI Integration

---

### 📦 1. Core Inventory Management System

The largest contribution to this project — a complete, production-grade, full-stack inventory management module built from scratch.

#### 🗄️ Database Models → `backend/models/inventory.py`

Designed and built the entire inventory database schema with **5 tables**:

| Table | Purpose |
|:---|:---|
| `products` | Stores every product: SKU, name, supplier link, image, unit of measure, keywords, and `low_stock_threshold` |
| `categories` | Product categories with a configurable discount percentage |
| `product_categories` | Many-to-many relationship between products and categories |
| `stock_batches` | Each delivery of a product as a separate batch — buying price, retail price, quantity, manufacture date, expiry date |
| `stock_batch_edit_history` | Full audit trail — records every change: who changed it, what was changed, when, and why |

---

#### 🔌 Backend REST API → `backend/routers/inventory_router.py`

Built **14+ RESTful API endpoints** that power the entire inventory system:

| Method | Endpoint | Description |
|:---|:---|:---|
| `GET` | `/inventory/products` | Fetch all products (scaled to 10,000 limit to support 1,854+ products) |
| `POST` | `/inventory/products` | Create a new product |
| `PUT` | `/inventory/products/{id}` | Update product details |
| `DELETE` | `/inventory/products/{id}` | Delete a product and all its associated batches |
| `GET` | `/inventory/categories` | Get all categories |
| `POST` | `/inventory/categories` | Create a new category with discount support |
| `GET` | `/inventory/low-stock` | Get all products currently below their alert threshold |
| `GET` | `/inventory/stock-history` | Retrieve the full stock change audit log |
| `POST` | `/inventory/backfill-history` | Sync any missing batch records into the history log |
| `GET` | `/inventory/products/{id}/batches` | Get all batches for a specific product |
| `POST` | `/inventory/batches` | Receive a new stock delivery batch |
| `PUT` | `/inventory/batches/{id}` | Edit batch quantity/price (automatically logs the change) |
| `GET` | `/inventory/batches/{id}/history` | Get the change history for a single batch |
| `POST` | `/inventory/upload-image` | Upload product or batch images (MIME validation + 5MB size limit) |
| `POST` | `/inventory/generate-keywords` | AI-generates SEO keywords from a product's name and description |

---

#### 🖥️ Frontend Admin Panel → `frontend/src/pages/AdminInventory.jsx`

The **largest and most complex page** in the project (**921 lines** of React). This file handles 3 tabbed views:

**Tab 1 — Product List**
- 📋 Product table with SKU, image, name, category, stock level, cost price, retail price, **profit per unit**, and **estimated total profit**
- 🔍 Search by name or SKU; filter by category; filter by stock status (In Stock / Low / Out of Stock); sort by name / price / stock / profit
- ➕ **Add Stock** button — opens a modal to receive a new batch for any product
- ✏️ **Edit** button — pre-fills the full product edit form
- 🗑️ **Delete** button — safely deletes a product and all its batches with a confirmation step
- 💰 **Batch Price Manager** — click "Prices" to open a side panel showing all batches with inline quantity and price editing
- 📊 **Stock Adjustment modal** — manually remove damaged or expired stock with an automatic reason log

**Tab 2 — Create Product**
- Full product creation form: name, SKU (auto-generated if left blank), supplier selector, unit of measure, low stock threshold
- 🖼️ **Drag-and-drop image uploader** with live preview
- ✂️ **Image Cropper** — crop and resize before uploading
- 🏷️ **Category multi-selector** with checkboxes
- 🤖 **AI Keyword Generator** — one-click button that asks GPT to suggest SEO hashtag keywords based on the product name
- Manual keyword tag editor — type and press Enter to add custom tags

**Tab 3 — Create Category**
- Form to create product categories with a **global discount percentage** per category

---

#### 📊 Stock Change Log → `frontend/src/pages/AdminStockHistory.jsx`

- 📅 **Date picker** — filter all stock changes by any specific day
- 🔍 Search by product name, SKU, batch number, or admin ID
- **Summary cards** — Daily Changes, Products Affected, Units Added, Units Removed, Current Stock-Outs
- 🖨️ **"Generate Daily Report" button** — generates a printable, A4 formatted PDF report with executive summary and signature fields
- 🔄 **"Sync Missing" button** — backfills history for any batches added before the audit trail existed

---

#### 🔴 Low Stock Alerts → `frontend/src/pages/AdminLowStock.jsx`

- Separates alerts into **Out of Stock** and **Running Low** sections
- Shows current quantity, threshold, and shortage amount for each product
- Dynamic badge in the sidebar navigation showing live count of active alerts

---

### 🤖 2. AI Reorder Agent (ReAct Framework)

Built a fully autonomous AI agent using the OpenAI API with a custom ReAct (Reason + Act) reasoning loop that independently identifies low-stock products and drafts purchase orders.

#### Backend → `backend/routers/ai_agent_router.py`

- **`POST /ai-agent/run-reorder`** — triggers the full agent pipeline
- Implements the **ReAct pattern** as a Python `while` loop:
  1. The system prompt is sent to GPT-4o-mini with the available tools defined
  2. GPT decides which tool to call → Python executes it → result is sent back
  3. Loop repeats until GPT produces a final Markdown report
- **Safety guard**: max 10 iterations to prevent infinite loops
- Custom system prompt engineered to enforce a strict workflow on the agent

#### Agent Tools → `backend/services/agent_tools.py`

Built **3 custom tools** the AI agent can call autonomously:

| Tool | What It Does |
|:---|:---|
| `get_low_stock_products()` | Queries the database and returns all products below their reorder threshold |
| `get_supplier_details(supplier_id)` | Looks up a supplier's name, email address, and phone number |
| `draft_purchase_order(product, qty, supplier, email)` | Simulates drafting a formal reorder purchase email |

Also wrote the **OpenAI function-calling JSON schemas** for all 3 tools so the LLM knows exactly how to invoke them.

#### Frontend → `frontend/src/pages/AdminAIAgent.jsx`

- **"Run Agent Now"** button with animated loading spinner
- Live loading state showing the 4 reasoning phases the agent goes through
- **Markdown report parser** — converts raw GPT Markdown output into structured React cards
- ✅ **Drafted Purchase Orders** section — product name, quantity, supplier, and email in clean UI cards
- ⚠️ **Missing Supplier Alerts** section — highlights products that couldn't be processed due to missing supplier data
- Summary bar showing total orders drafted and the last-run timestamp

---

### 📷 3. AI Auto Label Scanning (GPT-4o Vision)

Built an AI-powered label scanner so admins can photograph a product label and have batch details auto-filled — no manual typing needed.

#### Backend → `backend/routers/ai_router.py`

- **`POST /ai/scan-label`** — accepts a raw image file upload
- Converts the image to a base64 string and sends it to **GPT-4o Vision**
- Custom system prompt tuned specifically for **Sri Lankan supermarket label formats** — handles dot-matrix printer fonts, OCR-like issues (e.g., `'3B0'` → `'380.00'`), and Sinhala/English mixed labels
- Returns a clean structured JSON object containing: retail price, manufacture date, expiry date, batch number
- Uses Pydantic's `response_format` for guaranteed structured output (no hallucinated fields)

#### AI Schema → `backend/schemas/ai_schema.py`

- Defined the `LabelDataExtraction` Pydantic model for fully type-safe AI responses

#### Frontend Integration → `AdminInventory.jsx` (Receive Stock modal)

Two scanning methods built into the "Add Stock" modal:
- 📁 **"Upload Label" button** — select an image file from disk to scan
- 📷 **"Take Photo" button** — opens the device camera in real-time
  - Full webcam stream handler using the browser's `getUserMedia` API
  - Captures a still frame from the live video feed
  - Sends the frame directly to the AI scanner endpoint
- After scanning: **batch number, retail price, manufacture date, and expiry date fields are auto-filled** in the form

---

### 🌱 4. Mock Data Generator → `backend/generate_mock_data.py`

Built a database seeding script to generate realistic test data:
- 4 suppliers with real contact details (names, emails, phone numbers, contact persons)
- 4 product categories
- 8 products linked to correct categories and suppliers
- 1–2 stock batches per product with randomised quantities, pricing, manufacture dates, and expiry dates

---

### 🐛 5. Bug Fixes & System Improvements

| Fix | Problem | Solution |
|:---|:---|:---|
| **Product limit bug** | Backend returned a max of 1,000 products — AI Agent saw all 1,854 products but Admin UI only showed ~1,000 | Increased the query limit to 10,000 so the Admin UI and AI Agent always see the same data |
| **Expiry date validation** | No check if expiry date was earlier than manufacture date | Added frontend form validation to block saving with invalid dates |
| **Negative stock guard** | No check for negative quantities or prices on form submit | Added validation on both the frontend and backend |
| **Image upload security** | No file type or size restrictions on uploads | Added MIME type whitelist (JPEG, PNG, WebP) + 5MB hard limit with chunked reading |

---

### 📁 Files I Owned

| File | Role |
|:---|:---|
| `backend/models/inventory.py` | Database schema — 5 tables |
| `backend/routers/inventory_router.py` | Inventory REST API — 14+ endpoints |
| `backend/routers/ai_agent_router.py` | AI Reorder Agent — ReAct loop backend |
| `backend/routers/ai_router.py` | AI Label Scanner — GPT-4o Vision backend |
| `backend/services/agent_tools.py` | Agent tool functions + OpenAI JSON schemas |
| `backend/schemas/ai_schema.py` | Pydantic model for label scan response |
| `backend/generate_mock_data.py` | Database seeder script |
| `frontend/src/pages/AdminInventory.jsx` | Main inventory dashboard (921 lines) |
| `frontend/src/pages/AdminLowStock.jsx` | Low stock alerts page |
| `frontend/src/pages/AdminStockHistory.jsx` | Stock audit log + daily report printer |
| `frontend/src/pages/AdminAIAgent.jsx` | AI Reorder Agent dashboard |

---

## 📄 License

This project was developed for academic purposes as part of the **IT2021 — Artificial Intelligence and Machine Learning Project Module** at the **Sri Lanka Institute of Information Technology (SLIIT)**.
