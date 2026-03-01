"""
Flask API Server for Screenshot Tool
"""

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from browser_agent import ScreenshotAgent
import os

app = Flask(__name__)

# Enable CORS for all origins and methods
CORS(app, resources={
    r"/*": {
        "origins": "*",
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# Initialize Screenshot Agent
agent = ScreenshotAgent()


@app.route('/')
def home():
    return jsonify({
        "message": "📸 Screenshot Tool API",
        "endpoints": {
            "/capture": "POST - Capture screenshot",
            "/analyze": "POST - Analyze screenshot with AI",
            "/chat": "POST - Chat about website",
            "/health": "GET - Health check"
        }
    })


@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "healthy", "message": "API is running! 🚀"})


@app.route('/capture', methods=['POST', 'OPTIONS'])
def capture_screenshot():
    """
    Capture screenshot of a website
    """
    if request.method == 'OPTIONS':
        return jsonify({"status": "ok"}), 200
    
    try:
        data = request.json
        url = data.get('url')
        full_page = data.get('full_page', False)
        
        if not url:
            return jsonify({
                "success": False,
                "error": "URL is required"
            }), 400
        
        # Add https if not present
        if not url.startswith('http'):
            url = 'https://' + url
        
        # Capture screenshot
        result = agent.capture_screenshot(url, full_page)
        
        if result['success']:
            return jsonify(result)
        else:
            return jsonify(result), 500
            
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route('/analyze', methods=['POST', 'OPTIONS'])
def analyze_screenshot():
    """
    Analyze screenshot with AI
    """
    if request.method == 'OPTIONS':
        return jsonify({"status": "ok"}), 200
    
    try:
        data = request.json
        image_base64 = data.get('image')
        url = data.get('url')
        
        if not url:
            return jsonify({
                "success": False,
                "error": "URL is required"
            }), 400
        
        result = agent.analyze_screenshot(image_base64, url)
        return jsonify(result)
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route('/chat', methods=['POST', 'OPTIONS'])
def chat():
    """
    Chat about the website
    """
    if request.method == 'OPTIONS':
        return jsonify({"status": "ok"}), 200
    
    try:
        data = request.json
        url = data.get('url')
        question = data.get('question')
        
        if not url or not question:
            return jsonify({
                "success": False,
                "error": "URL and question are required"
            }), 400
        
        result = agent.chat_about_website(url, question)
        return jsonify(result)
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route('/download/<filename>', methods=['GET'])
def download_screenshot(filename):
    """
    Download screenshot file
    """
    try:
        filepath = os.path.join('screenshots', filename)
        if os.path.exists(filepath):
            return send_file(filepath, as_attachment=True)
        else:
            return jsonify({"error": "File not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.after_request
def after_request(response):
    """Add CORS headers to every response"""
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
    return response


if __name__ == '__main__':
    print("🚀 Starting Screenshot Tool API...")
    print("📍 Server running at http://localhost:5000")
    app.run(debug=True, port=5001, host='0.0.0.0')
