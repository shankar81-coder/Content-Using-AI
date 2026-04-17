const API_KEY_INPUT = document.getElementById('apiKey');
        const TEST_BTN = document.getElementById('testBtn');
        const TEST_RESULT = document.getElementById('testResult');
        
        const MODEL_NAME = 'gemini-2.5-flash';
        
        let currentVisionImageBase64 = null;
        
        // Set example prompt
        window.setExamplePrompt = function(prompt) {
            document.getElementById('imageGenPrompt').value = prompt;
        };
        
        // Tab switching
        window.switchTab = function(tab) {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            
            if (tab === 'text') {
                document.querySelector('.tab:first-child').classList.add('active');
                document.getElementById('textTab').classList.add('active');
            } else if (tab === 'vision') {
                document.querySelectorAll('.tab')[1].classList.add('active');
                document.getElementById('visionTab').classList.add('active');
            } else if (tab === 'imagegen') {
                document.querySelectorAll('.tab')[2].classList.add('active');
                document.getElementById('imagegenTab').classList.add('active');
            }
        };
        
        // Test API key
        TEST_BTN.addEventListener('click', async () => {
            const apiKey = API_KEY_INPUT.value.trim();
            if (!apiKey) {
                TEST_RESULT.innerHTML = '<div class="error">Please paste your API key</div>';
                return;
            }
            
            TEST_RESULT.innerHTML = '<div class="loading">Testing API key...</div>';
            
            try {
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-goog-api-key': apiKey
                    },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: "Say 'API key works!'" }] }]
                    })
                });
                
                const data = await response.json();
                
                if (response.ok && data.candidates) {
                    TEST_RESULT.innerHTML = '<div class="success">✅ API key works! You can now use all features.</div>';
                } else {
                    TEST_RESULT.innerHTML = `<div class="error">❌ API Error: ${data.error?.message || 'Unknown error'}</div>`;
                }
            } catch (error) {
                TEST_RESULT.innerHTML = `<div class="error">❌ Network Error: ${error.message}</div>`;
            }
        });
        
        // ============ TEXT GENERATION ============
        function getSystemPrompt(contentType, userPrompt) {
            const prompts = {
                youtube: `Write a detailed YouTube script based on: "${userPrompt}"
Requirements: Strong hook, timestamps like [0:15], call to action, 3-5 minutes, conversational tone`,
                reel: `Write an Instagram Reel script (60 seconds) based on: "${userPrompt}"
Requirements: Max 200 words, hook in first 3 seconds ALL CAPS, line breaks, 3-5 emojis, CTA`,
                linkedin: `Write a LinkedIn post based on: "${userPrompt}"
Requirements: Professional but conversational, 3-4 paragraphs, engaging hook, 3 hashtags`,
                copywriting: `Write ad copy using AIDA model based on: "${userPrompt}"
Requirements: 3 variations, each with Headline + 50 words + CTA, persuasive`,
                ghostwriting: `Transform these notes into polished article: "${userPrompt}"
Requirements: 300-500 words, Intro → Body → Conclusion, keep original voice`
            };
            return prompts[contentType] || prompts.youtube;
        }
        
        document.getElementById('generateTextBtn').addEventListener('click', async () => {
            const apiKey = API_KEY_INPUT.value.trim();
            const contentType = document.getElementById('contentType').value;
            let userPrompt = document.getElementById('userPrompt').value.trim();
            const outputDiv = document.getElementById('textOutput');
            
            if (!apiKey) { outputDiv.innerHTML = '<div class="error">Enter API key first</div>'; return; }
            if (!userPrompt) {
                const demos = {
                    youtube: "How to learn any skill in 30 days for beginners",
                    reel: "3 morning habits that changed my life",
                    linkedin: "I just got promoted to Senior Developer after 2 years",
                    copywriting: "Noise-cancelling headphones for remote workers",
                    ghostwriting: "Remote work is great but lonely. Hybrid is better."
                };
                userPrompt = demos[contentType];
                document.getElementById('userPrompt').value = userPrompt;
            }
            
            outputDiv.innerHTML = '<div class="loading">⏳ Generating...</div>';
            
            try {
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: getSystemPrompt(contentType, userPrompt) }] }],
                        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
                    })
                });
                const data = await response.json();
                if (response.ok && data.candidates) {
                    outputDiv.innerHTML = data.candidates[0].content.parts[0].text;
                } else {
                    outputDiv.innerHTML = `<div class="error">Error: ${data.error?.message}</div>`;
                }
            } catch (error) {
                outputDiv.innerHTML = `<div class="error">Error: ${error.message}</div>`;
            }
        });
        
        // ============ IMAGE UNDERSTANDING (VISION) ============
        document.getElementById('visionImage').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    currentVisionImageBase64 = event.target.result;
                    document.getElementById('visionPreview').innerHTML = `<img src="${currentVisionImageBase64}" class="image-preview">`;
                };
                reader.readAsDataURL(file);
            }
        });
        
        document.getElementById('generateVisionBtn').addEventListener('click', async () => {
            const apiKey = API_KEY_INPUT.value.trim();
            const prompt = document.getElementById('visionPrompt').value.trim();
            const outputDiv = document.getElementById('visionOutput');
            
            if (!apiKey) { outputDiv.innerHTML = '<div class="error">Enter API key first</div>'; return; }
            if (!currentVisionImageBase64) { outputDiv.innerHTML = '<div class="error">Please upload an image first</div>'; return; }
            if (!prompt) { outputDiv.innerHTML = '<div class="error">Please enter a question/prompt</div>'; return; }
            
            outputDiv.innerHTML = '<div class="loading">🔍 Analyzing image...</div>';
            
            try {
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
                    body: JSON.stringify({
                        contents: [{
                            parts: [
                                { text: prompt },
                                { inlineData: { mimeType: "image/jpeg", data: currentVisionImageBase64.split(',')[1] } }
                            ]
                        }]
                    })
                });
                const data = await response.json();
                if (response.ok && data.candidates) {
                    outputDiv.innerHTML = data.candidates[0].content.parts[0].text;
                } else {
                    outputDiv.innerHTML = `<div class="error">Error: ${data.error?.message}</div>`;
                }
            } catch (error) {
                outputDiv.innerHTML = `<div class="error">Error: ${error.message}</div>`;
            }
        });
        
        // ============ AI IMAGE CREATION (FIXED SVG RENDERING) ============
        
        async function generateSVG(apiKey, description) {
            const prompt = `Create a beautiful, colorful SVG image based on this description: "${description}"

IMPORTANT: Return ONLY valid SVG code that will render properly. Follow these rules:

1. Start with: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="100%" height="100%">
2. Add a background color first (use light colors like #f0f8ff, #fff8f0, or #f5f5dc)
3. Use actual SVG elements: <rect>, <circle>, <path>, <polygon>, <ellipse>, <line>
4. Use vibrant, attractive colors (red, blue, green, yellow, orange, purple)
5. Add proper styling with fill, stroke, stroke-width
6. Close with: </svg>
7. DO NOT add any text outside the SVG tags
8. DO NOT use markdown code blocks

Example of good SVG:
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="100%" height="100%">
  <rect width="800" height="600" fill="#87CEEB"/>
  <circle cx="400" cy="300" r="100" fill="#FFD700"/>
  <rect x="350" y="400" width="100" height="150" fill="#8B4513"/>
  <polygon points="300,400 400,300 500,400" fill="#FF0000"/>
</svg>

Now create an SVG for: "${description}"`;
            
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { temperature: 0.9, maxOutputTokens: 4096 }
                })
            });
            
            const data = await response.json();
            if (!response.ok || !data.candidates) {
                throw new Error(data.error?.message || 'Failed to generate image');
            }
            
            let svgCode = data.candidates[0].content.parts[0].text;
            
            // Clean up markdown code blocks
            svgCode = svgCode.replace(/```svg\n?/gi, '');
            svgCode = svgCode.replace(/```html\n?/gi, '');
            svgCode = svgCode.replace(/```\n?/g, '');
            svgCode = svgCode.trim();
            
            // Extract SVG if there's extra text
            const svgMatch = svgCode.match(/<svg[\s\S]*<\/svg>/i);
            if (svgMatch) {
                svgCode = svgMatch[0];
            }
            
            // Add default background if missing
            if (!svgCode.includes('<rect') && !svgCode.includes('fill="') && !svgCode.includes('background')) {
                svgCode = svgCode.replace('<svg', '<svg><rect width="800" height="600" fill="#f0f8ff"/>');
            }
            
            return svgCode;
        }
        
        function renderSVG(svgCode, container) {
            // Clear container
            container.innerHTML = '';
            
            // Create wrapper div
            const wrapper = document.createElement('div');
            wrapper.className = 'svg-container';
            wrapper.style.minHeight = '450px';
            wrapper.style.display = 'flex';
            wrapper.style.alignItems = 'center';
            wrapper.style.justifyContent = 'center';
            wrapper.style.background = '#f8f9fa';
            
            // Insert SVG directly
            wrapper.innerHTML = svgCode;
            
            // Fix SVG to ensure it displays properly
            const svgElement = wrapper.querySelector('svg');
            if (svgElement) {
                svgElement.setAttribute('width', '100%');
                svgElement.setAttribute('height', 'auto');
                svgElement.style.maxWidth = '100%';
                svgElement.style.maxHeight = '400px';
            }
            
            container.appendChild(wrapper);
            
            // Add view code button
            const details = document.createElement('details');
            details.style.marginTop = '15px';
            details.style.textAlign = 'left';
            details.style.width = '100%';
            
            const summary = document.createElement('summary');
            summary.textContent = 'View SVG Code';
            summary.style.cursor = 'pointer';
            summary.style.color = '#666';
            
            const codePre = document.createElement('pre');
            codePre.style.background = '#f0f0f0';
            codePre.style.padding = '10px';
            codePre.style.borderRadius = '8px';
            codePre.style.overflowX = 'auto';
            codePre.style.fontSize = '11px';
            codePre.style.marginTop = '10px';
            codePre.textContent = svgCode;
            
            details.appendChild(summary);
            details.appendChild(codePre);
            container.appendChild(details);
            
            // Add success message
            const successMsg = document.createElement('small');
            successMsg.style.display = 'block';
            successMsg.style.marginTop = '10px';
            successMsg.style.color = '#34a853';
            successMsg.innerHTML = '✅ Image created using AI-generated SVG!';
            container.appendChild(successMsg);
        }
        
        document.getElementById('generateImageBtn').addEventListener('click', async () => {
            const apiKey = API_KEY_INPUT.value.trim();
            const description = document.getElementById('imageGenPrompt').value.trim();
            const outputDiv = document.getElementById('imageOutput');
            
            if (!apiKey) {
                outputDiv.innerHTML = '<div class="error">❌ Enter API key first</div>';
                return;
            }
            
            if (!description) {
                outputDiv.innerHTML = '<div class="error">❌ Please describe the image you want to create</div>';
                return;
            }
            
            outputDiv.innerHTML = '<div class="loading">🎨 AI is creating your image... (10-15 seconds)</div>';
            
            try {
                const svgCode = await generateSVG(apiKey, description);
                renderSVG(svgCode, outputDiv);
            } catch (error) {
                outputDiv.innerHTML = `<div class="error">❌ Error: ${error.message}<br><br>
                Try a simpler description like:<br>
                • "A red circle on blue background"<br>
                • "A simple house with a tree"<br>
                • "A yellow sun with blue sky"</div>`;
            }
        });