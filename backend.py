from flask import Flask, request, jsonify
import google.generativeai as genai
import base64

app = Flask(__name__)
genai.configure(api_key="YOUR_KEY")
model = genai.GenerativeModel('gemini-2.0-flash-exp')

@app.route('/generate', methods=['POST'])
def generate():
    data = request.json
    prompt = data['prompt']
    image_data = data.get('image_base64')
    
    if image_data:
        response = model.generate_content([prompt, image_data])
    else:
        response = model.generate_content(prompt)
    
    return jsonify({'output': response.text})

if __name__ == '__main__':
    app.run(port=5000)