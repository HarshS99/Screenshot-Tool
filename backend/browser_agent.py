"""
Browser Agent using Playwright + Groq AI
"""

import os
import base64
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Playwright for screenshots
from playwright.sync_api import sync_playwright

# Groq for AI analysis
from groq import Groq


class ScreenshotAgent:
    def __init__(self):
        self.screenshot_dir = Path("screenshots")
        self.screenshot_dir.mkdir(exist_ok=True)
        
        # Initialize Groq client
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise ValueError("GROQ_API_KEY not found in .env file")
        
        self.groq_client = Groq(api_key=api_key)
        print("✅ Groq client initialized")
        
    def capture_screenshot(self, url: str, full_page: bool = False) -> dict:
        """
        Capture screenshot of a website using Playwright
        """
        try:
            print(f"📸 Capturing screenshot of: {url}")
            
            # Generate filename
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"screenshot_{timestamp}.png"
            filepath = self.screenshot_dir / filename
            
            # Use Playwright to capture screenshot
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True)
                page = browser.new_page(viewport={"width": 1920, "height": 1080})
                
                print(f"🌐 Navigating to {url}...")
                page.goto(url, wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(2000)
                
                print(f"📷 Taking screenshot...")
                page.screenshot(path=str(filepath), full_page=full_page)
                browser.close()
            
            with open(filepath, "rb") as img_file:
                base64_image = base64.b64encode(img_file.read()).decode('utf-8')
            
            print(f"✅ Screenshot saved: {filename}")
            
            return {
                "success": True,
                "filename": filename,
                "filepath": str(filepath),
                "base64": base64_image,
                "url": url
            }
            
        except Exception as e:
            print(f"❌ Error: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    def analyze_screenshot(self, image_base64: str, url: str) -> dict:
        """
        Analyze screenshot using Groq AI
        """
        try:
            print(f"🤖 Analyzing website: {url}")
            
            prompt = f"""
I captured a screenshot of: {url}

Provide analysis:
1. 🎨 Design Assessment
2. 📱 Mobile Friendliness
3. ⚡ Performance Tips
4. 🔍 SEO Observations
5. 💡 Top 3 Recommendations

Be concise and actionable.
"""
            
            response = self.groq_client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {"role": "system", "content": "You are a web design expert."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=1000,
                temperature=0.7
            )
            
            analysis = response.choices[0].message.content
            print("✅ Analysis complete")
            
            return {"success": True, "analysis": analysis}
            
        except Exception as e:
            print(f"❌ Analysis error: {str(e)}")
            return {"success": False, "error": str(e)}
    
    def chat_about_website(self, url: str, question: str) -> dict:
        """
        Chat about the website using Groq AI
        """
        try:
            response = self.groq_client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {"role": "system", "content": f"You are helping with website: {url}"},
                    {"role": "user", "content": question}
                ],
                max_tokens=800,
                temperature=0.7
            )
            
            return {"success": True, "answer": response.choices[0].message.content}
            
        except Exception as e:
            return {"success": False, "error": str(e)}
