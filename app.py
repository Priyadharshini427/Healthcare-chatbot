from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import json
from datetime import datetime
import os

app = Flask(__name__)
CORS(app)

# ============================================================================
# DISEASE-SYMPTOM DATABASE
# ============================================================================

DISEASE_DATABASE = {
    "Common Cold": {
        "symptoms": ["runny nose", "sneezing", "sore throat", "cough", "mild fever"],
        "diagnosis": "A viral infection affecting the upper respiratory tract, typically lasting 7-10 days.",
        "prescriptions": ["Paracetamol 500mg (3x daily)", "Cough syrup", "Throat lozenges", "Warm fluids"],
        "specialist": "General Physician",
        "severity": "Mild",
        "duration": "7-10 days"
    },
    "Flu (Influenza)": {
        "symptoms": ["high fever", "body aches", "fatigue", "cough", "sore throat", "chills"],
        "diagnosis": "A viral respiratory infection caused by influenza virus, more severe than common cold.",
        "prescriptions": ["Oseltamivir (Tamiflu) 75mg", "Paracetamol 500mg", "Ibuprofen 400mg", "Cough medicine"],
        "specialist": "General Physician / Pulmonologist",
        "severity": "Moderate",
        "duration": "1-2 weeks"
    },
    "COVID-19": {
        "symptoms": ["high fever", "dry cough", "fatigue", "loss of taste", "loss of smell", "difficulty breathing"],
        "diagnosis": "A viral respiratory disease caused by SARS-CoV-2, highly contagious.",
        "prescriptions": ["Isolation is primary treatment", "Paracetamol/Ibuprofen for fever", "Oxygen therapy if needed"],
        "specialist": "General Physician / Pulmonologist / Infectious Disease Specialist",
        "severity": "Moderate to Severe",
        "duration": "2-4 weeks"
    },
    "Allergic Rhinitis": {
        "symptoms": ["sneezing", "runny nose", "itchy eyes", "nasal congestion", "watery eyes"],
        "diagnosis": "An allergic inflammation of the nasal passages, triggered by allergens.",
        "prescriptions": ["Cetirizine 10mg", "Loratadine 10mg", "Nasal decongestant spray", "Antihistamine"],
        "specialist": "Allergist / Immunologist",
        "severity": "Mild",
        "duration": "Variable (seasonal or chronic)"
    },
    "Asthma": {
        "symptoms": ["shortness of breath", "wheezing", "chest tightness", "cough", "fatigue"],
        "diagnosis": "A chronic inflammatory airway disease causing breathing difficulties and airflow obstruction.",
        "prescriptions": ["Albuterol inhaler (as needed)", "Inhaled corticosteroids", "Leukotriene inhibitors"],
        "specialist": "Pulmonologist / Respiratory Specialist",
        "severity": "Moderate to Severe",
        "duration": "Chronic"
    },
    "Migraine": {
        "symptoms": ["severe headache", "nausea", "vomiting", "sensitivity to light", "pulsating pain"],
        "diagnosis": "A neurological condition characterized by intense, debilitating headaches often with visual disturbances.",
        "prescriptions": ["Sumatriptan 50mg", "Ibuprofen 400mg", "Metoclopramide for nausea"],
        "specialist": "Neurologist",
        "severity": "Moderate",
        "duration": "4-72 hours per episode"
    },
    "Gastroenteritis": {
        "symptoms": ["nausea", "vomiting", "diarrhea", "abdominal pain", "fever"],
        "diagnosis": "Inflammation of stomach and intestines, usually caused by viral or bacterial infection.",
        "prescriptions": ["Oral rehydration salts", "Metronidazole 400mg", "Paracetamol", "Bland diet"],
        "specialist": "Gastroenterologist / General Physician",
        "severity": "Mild to Moderate",
        "duration": "1-7 days"
    },
    "Urinary Tract Infection": {
        "symptoms": ["burning sensation urination", "frequent urination", "cloudy urine", "lower abdominal pain"],
        "diagnosis": "Bacterial infection of the urinary system affecting bladder or urethra.",
        "prescriptions": ["Ciprofloxacin 500mg", "Nitrofurantoin 100mg", "Cranberry supplement"],
        "specialist": "Urologist / General Physician",
        "severity": "Mild to Moderate",
        "duration": "3-7 days with treatment"
    },
    "Chickenpox": {
        "symptoms": ["fever", "fatigue", "body aches", "rash with blisters", "itching"],
        "diagnosis": "A highly contagious viral infection causing characteristic fluid-filled blisters.",
        "prescriptions": ["Acyclovir 800mg", "Calamine lotion", "Paracetamol for fever", "Antihistamine for itching"],
        "specialist": "Dermatologist / General Physician",
        "severity": "Moderate",
        "duration": "7-10 days"
    },
    "Anxiety": {
        "symptoms": ["restlessness", "rapid heartbeat", "excessive worry", "difficulty concentrating", "insomnia"],
        "diagnosis": "A mental health disorder characterized by persistent worry, fear, and physical tension.",
        "prescriptions": ["SSRIs (Sertraline, Escitalopram)", "Beta-blockers for symptoms", "Counseling recommended"],
        "specialist": "Psychiatrist / Psychologist / Mental Health Counselor",
        "severity": "Mild to Moderate",
        "duration": "Chronic (requires ongoing treatment)"
    }
}

# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

def normalize_text(text):
    """Convert text to lowercase and remove extra whitespace."""
    return text.lower().strip()

def find_matching_diseases(user_symptoms):
    """
    Match user symptoms with diseases in the database.
    Returns diseases sorted by number of matching symptoms.
    """
    user_symptoms = [normalize_text(s) for s in user_symptoms]
    
    disease_matches = []
    
    for disease, data in DISEASE_DATABASE.items():
        db_symptoms = [normalize_text(s) for s in data["symptoms"]]
        
        # Count matching symptoms
        matches = sum(1 for symptom in user_symptoms if any(symptom in db_sym for db_sym in db_symptoms))
        
        if matches > 0:
            disease_matches.append({
                "disease": disease,
                "match_score": matches,
                "data": data
            })
    
    # Sort by match score (highest first)
    return sorted(disease_matches, key=lambda x: x["match_score"], reverse=True)

def extract_symptoms(text):
    """Extract symptoms from user input by splitting on common delimiters."""
    delimiters = [',', 'and', '&', 'also', ';']
    symptoms = [text]
    
    for delimiter in delimiters:
        new_symptoms = []
        for symptom in symptoms:
            new_symptoms.extend(symptom.split(delimiter))
        symptoms = new_symptoms
    
    return [s.strip() for s in symptoms if s.strip()]

def generate_bot_response(user_message):
    """Generate chatbot response based on user input."""
    normalized_message = normalize_text(user_message)
    
    # Greeting responses
    if any(word in normalized_message for word in ["hello", "hi", "hey", "greetings"]):
        return {
            "text": "👋 Hello! Welcome to the Healthcare Chatbot. I'm here to help you identify possible health conditions based on your symptoms. Please describe your symptoms, and I'll provide diagnosis information, medication suggestions, and specialist recommendations.",
            "type": "greeting"
        }
    
    # Farewell responses
    if any(word in normalized_message for word in ["bye", "goodbye", "farewell", "see you"]):
        return {
            "text": "👋 Thank you for using Healthcare Chatbot. Take care of yourself! Remember to consult a doctor if symptoms persist. Stay healthy!",
            "type": "farewell"
        }
    
    # Help request
    if "help" in normalized_message and len(normalized_message.split()) <= 3:
        return {
            "text": "📋 Here's how I can help you:\n\n1. **Describe Symptoms**: Tell me your symptoms (e.g., 'fever, cough, sore throat')\n2. **Get Diagnosis**: I'll identify possible diseases\n3. **View Medications**: Get information about prescribed treatments\n4. **Find Specialist**: Get recommendations for which doctor to consult\n5. **Track Health**: Save your consultation history\n\nJust type your symptoms and I'll assist you!",
            "type": "help"
        }
    
    # Try to extract and match symptoms from the message
    symptoms = extract_symptoms(user_message)
    
    # If we have symptoms, try to match them
    if len(symptoms) > 0:
        matches = find_matching_diseases(symptoms)
        
        if matches and len(matches) > 0:
            # Build response with top 3 matches
            response_text = "🔍 **Based on your symptoms, here are possible conditions:**\n\n"
            
            for i, match in enumerate(matches[:3], 1):
                disease = match["disease"]
                data = match["data"]
                
                response_text += f"**{i}. {disease}**\n"
                response_text += f"   📋 Diagnosis: {data['diagnosis']}\n"
                response_text += f"   💊 Medications: {', '.join(data['prescriptions'][:2])}...\n"
                response_text += f"   👨‍⚕️ Specialist: {data['specialist']}\n"
                response_text += f"   ⏱️ Duration: {data['duration']}\n\n"
            
            response_text += "⚠️ **IMPORTANT**: This is for informational purposes only. Please consult a qualified healthcare professional for proper diagnosis and treatment."
            
            return {
                "text": response_text,
                "type": "symptom_analysis",
                "diseases": [m["disease"] for m in matches[:3]]
            }
    
    # If no matches found but symptoms were provided
    if len(symptoms) > 0:
        return {
            "text": "🤔 I couldn't find a match for those symptoms in my database. Please try describing your symptoms differently, or consult a doctor if symptoms persist.",
            "type": "no_match"
        }
    
    # Default response - ask for symptoms
    return {
        "text": "😊 I'm here to help with health-related questions. Please describe your symptoms (e.g., 'fever, cough, headache') and I'll provide information about possible conditions.",
        "type": "default"
    }

# ============================================================================
# FLASK ROUTES
# ============================================================================

@app.route('/')
def home():
    """Render the main chatbot interface."""
    return render_template('index.html')

@app.route('/api/chat', methods=['POST'])
def chat():
    """
    API endpoint for chatbot messages.
    Accepts JSON with 'message' field and returns bot response.
    """
    try:
        data = request.json
        user_message = data.get('message', '').strip()
        
        if not user_message:
            return jsonify({"error": "Message cannot be empty"}), 400
        
        # Generate bot response
        bot_response = generate_bot_response(user_message)
        
        return jsonify({
            "success": True,
            "response": bot_response["text"],
            "type": bot_response.get("type", "default"),
            "timestamp": datetime.now().isoformat()
        }), 200
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/get_disease_info', methods=['POST'])
def get_disease_info():
    """
    Get detailed information about a specific disease.
    Accepts JSON with 'disease' field.
    """
    try:
        data = request.json
        disease_name = data.get('disease', '').strip()
        
        if disease_name not in DISEASE_DATABASE:
            return jsonify({"error": "Disease not found"}), 404
        
        disease_data = DISEASE_DATABASE[disease_name]
        
        return jsonify({
            "success": True,
            "disease": disease_name,
            "data": disease_data
        }), 200
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/health_tips', methods=['GET'])
def health_tips():
    """Return health tips to be displayed dynamically."""
    tips = [
        "💧 Stay hydrated: Drink at least 8 glasses of water daily.",
        "😴 Get adequate sleep: Aim for 7-9 hours of quality sleep each night.",
        "🏃 Exercise regularly: At least 30 minutes of physical activity daily.",
        "🥗 Eat healthy: Include fruits, vegetables, and whole grains in your diet.",
        "🧘 Manage stress: Practice meditation or yoga to reduce stress.",
        "🚭 Avoid smoking: Smoking increases the risk of multiple diseases.",
        "🍷 Limit alcohol: Excessive alcohol consumption harms your health.",
        "✋ Wash hands frequently: Especially before eating and after restroom use.",
        "💉 Get vaccinated: Follow recommended vaccination schedules.",
        "📋 Regular checkups: Visit your doctor for annual health screenings."
    ]
    
    import random
    return jsonify({
        "success": True,
        "tip": random.choice(tips)
    }), 200

@app.route('/api/diseases', methods=['GET'])
def get_all_diseases():
    """Return list of all diseases in the database."""
    return jsonify({
        "success": True,
        "diseases": list(DISEASE_DATABASE.keys()),
        "count": len(DISEASE_DATABASE)
    }), 200

# ============================================================================
# ERROR HANDLERS
# ============================================================================

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Endpoint not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({"error": "Internal server error"}), 500

# ============================================================================
# MAIN
# ============================================================================

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)