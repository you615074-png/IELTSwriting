import os
import json
import requests

# Load from environment variable, or replace with your actual key for testing
DEEPSEEK_API_KEY = os.environ.get("DEEPSEEK_API_KEY", "sk-d518d0f07a734bc183f5da4d3d91c964")
DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions"

def read_file(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            return f.read().strip()
    except FileNotFoundError:
        print(f"Error: {filepath} not found.")
        return ""

def grade_essay():
    # Read input files
    prompt = read_file("prompt.txt")
    task = read_file("task.txt")
    essay = read_file("essay.txt")

    if not prompt or not task or not essay:
        print("Missing required input files. Please ensure prompt.txt, task.txt, and essay.txt exist and are populated.")
        return None

    # Construct the messages
    messages = [
        {"role": "system", "content": prompt},
        {"role": "user", "content": f"Task Prompt:\n{task}\n\nStudent Essay:\n{essay}"}
    ]

    # API Request payload
    # Note: DeepSeek API is highly compatible with OpenAI API structure
    payload = {
        "model": "deepseek-chat",
        "messages": messages,
        "response_format": {"type": "json_object"} # Force JSON output
    }
    
    headers = {
        "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
        "Content-Type": "application/json"
    }

    print("Sending request to DeepSeek API...")
    try:
        response = requests.post(DEEPSEEK_API_URL, headers=headers, json=payload)
        response.raise_for_status() # Raise exception for bad status codes
        
        data = response.json()
        content = data['choices'][0]['message']['content']
        
        # Parse JSON
        parsed_result = json.loads(content)
        
        # Validate required fields
        required_fields = ["overall_band", "sub_scores", "general_feedback", "improvement_advice", "corrections"]
        missing_fields = [field for field in required_fields if field not in parsed_result]
        
        if missing_fields:
            print(f"Warning: Missing fields in JSON response: {missing_fields}")
            
        print("\nSuccessfully parsed response:")
        print(json.dumps(parsed_result, indent=2))
        return parsed_result
        
    except requests.exceptions.RequestException as e:
        print(f"API Request failed: {e}")
        if e.response is not None:
            print(f"Response content: {e.response.text}")
    except json.JSONDecodeError as e:
        print(f"Failed to parse JSON response: {e}")
        print(f"Raw content returned by LLM: {content}")
    except Exception as e:
        print(f"An unexpected error occurred: {e}")

if __name__ == "__main__":
    grade_essay()
