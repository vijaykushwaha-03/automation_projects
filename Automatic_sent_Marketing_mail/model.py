# model.py
import os
import json
import time
import requests
import validators
import pandas as pd
import pygsheets
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser

# -------------------- Load environment --------------------
load_dotenv()

# -------------------- Google Sheets Authorization --------------------
def authorize():
    creds_json = os.getenv("GOOGLE_CREDS_JSON")
    if not creds_json:
        raise EnvironmentError("Set GOOGLE_CREDS_JSON in .env")
    creds_dict = json.loads(creds_json)
    return pygsheets.authorize(service_account_info=creds_dict)

# -------------------- Sheet Functions --------------------
def fetch_sheet_df(sheet_url):
    gc = authorize()
    sh = gc.open_by_url(sheet_url)
    wks = sh[0]
    df = wks.get_as_df()
    return df

def save_df_to_sheet(sheet_url, df):
    gc = authorize()
    sh = gc.open_by_url(sheet_url)
    wks = sh[0]
    wks.set_dataframe(df, (1, 1))
    return True

def validate_sheet_format(df):
    required_cols = ["Name", "Mobile", "Email", "Website"]
    if list(df.columns[:4]) != required_cols:
        return False, f"Required columns: {required_cols}"
    return True, "Valid"

# -------------------- Web Scraper --------------------
def scrape_website(url, max_chars=7000):
    if not validators.url(url):
        return ""
    try:
        resp = requests.get(url, timeout=15, headers={"User-Agent": "Mozilla/5.0"})
        if resp.status_code != 200:
            return ""
        soup = BeautifulSoup(resp.text, "html.parser")
        for tag in soup(["script", "style", "iframe", "noscript"]):
            tag.decompose()
        return " ".join(soup.stripped_strings)[:max_chars]
    except Exception as e:
        return ""

# -------------------- AI Setup --------------------
def get_llm():
    return ChatGoogleGenerativeAI(
        model=os.getenv("GEN_AI_MODEL", "gemini-1.5-flash"),
        google_api_key=os.getenv("GOOGLE_API_KEY"),
        temperature=float(os.getenv("GEN_AI_TEMP", 0.1)),
        timeout=int(os.getenv("GEN_AI_TIMEOUT", 45))
    )

TARGET_PROMPT = PromptTemplate.from_template("""
You are a business analyst. Analyze the website content:

Input:
- Website URL: {website_url}
- Content: {website_content}

Output: JSON with fields: company_name, summary
Return ONLY the JSON string.
""")

EMAIL_PROMPT = PromptTemplate.from_template("""
Generate a professional cold email.

Input:
- My company: {my_company_json}
- Target company: {target_company_json}

Output: Email body only (plain text, 150-220 words)
""")

MY_COMPANY_JSON = {
    "company_name": "AI Agents Lab",
    "industry": "AI & Automation Services"
}

# -------------------- Pipeline --------------------
def run_pipeline(sheet_url, log_callback=None, max_rows=None):
    df = fetch_sheet_df(sheet_url)
    llm = get_llm()
    processed = 0

    # Add new columns if missing
    for col in ["Summary", "Email Body", "is_completed"]:
        if col not in df.columns:
            df[col] = ""

    for i, row in df.iterrows():
        if max_rows and processed >= max_rows:
            break

        url = row["Website"]
        if not url:
            if log_callback: log_callback(f"Row {i+1}: No URL, skipped")
            continue

        if log_callback: log_callback(f"Row {i+1}: Scraping {url}")
        content = scrape_website(url)

        # Analyze website
        try:
            target_json = TARGET_PROMPT | llm | StrOutputParser() | {"website_url": url, "website_content": content}
        except Exception as e:
            target_json = {"company_name": "Not Found", "summary": "Not Found"}

        # Generate cold email
        try:
            email_body = EMAIL_PROMPT | llm | StrOutputParser() | {
                "my_company_json": json.dumps(MY_COMPANY_JSON),
                "target_company_json": json.dumps(target_json)
            }
        except:
            email_body = "Failed to generate email"

        # Update DataFrame
        df.at[i, "Summary"] = target_json.get("summary", "Not Found")
        df.at[i, "Email Body"] = email_body
        df.at[i, "is_completed"] = True

        if log_callback: log_callback(f"Row {i+1}: Updated Summary & Email Body")
        processed += 1
        time.sleep(1)

    save_df_to_sheet(sheet_url, df)
    if log_callback: log_callback("✅ Pipeline completed, sheet updated")
