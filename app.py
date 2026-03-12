from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import json
import requests
import traceback
from datetime import datetime

app = Flask(__name__)
# Enable CORS for all routes so the frontend can communicate with the backend
CORS(app)

# Load API key
DEEPSEEK_API_KEY = os.environ.get("DEEPSEEK_API_KEY", "YOU_DEEPSEEK_API_KEY")
DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions"

def read_prompt(filepath="prompt.txt"):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            return f.read().strip()
    except FileNotFoundError:
        print(f"Error: {filepath} not found.")
        return ""

def log_to_history(task, essay, result):
    # Log everything to history.jsonl
    log_entry = {
        "timestamp": datetime.now().isoformat(),
        "input_task": task,
        "input_essay": essay,
        "ai_evaluation": result
    }
    try:
        with open("history.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps(log_entry, ensure_ascii=False) + "\n")
    except Exception as e:
        print(f"Failed to write to history file: {e}")

@app.route('/api/grade', methods=['POST'])
def grade_essay():
    try:
        # 1. Get task and essay from the client request
        data = request.json
        
        if not data:
            return jsonify({"error": "Request body must be JSON"}), 400
            
        task = data.get('task')
        essay = data.get('essay')
        
        if not task or not essay:
            return jsonify({"error": "Missing 'task' or 'essay' in request JSON"}), 400

        # ... (Read prompt code)
        prompt = read_prompt("prompt.txt")
        if not prompt:
            return jsonify({"error": "Failed to read system prompt from prompt.txt"}), 500

        # 3. Construct the LLM payload
        messages = [
            {"role": "system", "content": prompt},
            {"role": "user", "content": f"Task Prompt:\n{task}\n\nStudent Essay:\n{essay}"}
        ]

        payload = {
            "model": "deepseek-chat",
            "messages": messages,
            "response_format": {"type": "json_object"}
        }
        
        headers = {
            "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
            "Content-Type": "application/json"
        }

        # 4. Call the DeepSeek API
        print("Sending request to DeepSeek API...")
        response = requests.post(DEEPSEEK_API_URL, headers=headers, json=payload, verify=False) 
        
        if not response.ok:
            error_msg = f"API Request failed with status code {response.status_code}: {response.text}"
            print(error_msg)
            return jsonify({"error": error_msg}), response.status_code
            
        # 5. Parse and return the response
        response_data = response.json()
        content = response_data['choices'][0]['message']['content']
        parsed_result = json.loads(content)
        
        # 6. Log the request and response locally
        log_to_history(task, essay, parsed_result)
        print("Successfully graded essay and logged to history.jsonl!")
        
        return jsonify(parsed_result)
        
    except requests.exceptions.RequestException as e:
        error_msg = f"Network or API Request failed: {e}"
        print(error_msg)
        return jsonify({"error": error_msg}), 502
    except json.JSONDecodeError as e:
        error_msg = f"Failed to parse JSON from LLM: {e}"
        print(error_msg)
        return jsonify({"error": error_msg, "raw_content": content}), 500
    except Exception as e:
        error_msg = f"An unexpected error occurred: {str(e)}"
        print(error_msg)
        traceback.print_exc()
        return jsonify({"error": error_msg}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "Backend is running!"})

if __name__ == '__main__':
    print("Starting IELTS Grading API server on http://localhost:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)
