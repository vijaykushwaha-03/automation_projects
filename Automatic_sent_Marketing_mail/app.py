# app.py
import streamlit as st
import json
import os
from model import fetch_sheet_df, validate_sheet_format, save_df_to_sheet, run_pipeline

# -------------------- Streamlit Setup --------------------
st.set_page_config(page_title="AI Agents Lab CRM 🚀", layout="wide")
st.title("🌟 AI Agents Lab – Smart Outreach Dashboard 💌")
st.write("Paste a public Google Sheet URL with the format: Name | Mobile | Email | Website")

sheet_url = st.text_input("Enter Google Sheet URL:")

# -------------------- Sheet Handling --------------------
if sheet_url:
    try:
        df = fetch_sheet_df(sheet_url)
        valid, msg = validate_sheet_format(df)
        if not valid:
            st.error(f"❌ Sheet format invalid: {msg}")
        else:
            st.subheader("📊 Editable Sheet")
            edited = st.data_editor(df, use_container_width=True)

            col1, col2 = st.columns([1, 1])

            # Save Changes Button
            with col1:
                if st.button("💾 Save Changes"):
                    save_df_to_sheet(sheet_url, edited)
                    st.success("✅ Sheet updated!")

            # Run Pipeline Button
            with col2:
                if st.button("⚡ Run Pipeline (AI Summary & Email)"):
                    st.info("Pipeline started... This may take some time depending on sheet size.")

                    def log_callback(msg):
                        st.info(msg)

                    run_pipeline(sheet_url, log_callback=log_callback)
                    st.success("✅ Pipeline finished! Sheet updated automatically.")

    except Exception as e:
        st.error(f"Error: {e}")
