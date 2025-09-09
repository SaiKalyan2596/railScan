import os
import json
import logging
from datetime import datetime
from flask import Flask, render_template, request, jsonify, session, redirect, url_for

# Set up logging for debugging
logging.basicConfig(level=logging.DEBUG)

app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "railway-track-fitting-secret-key")

# Default user credentials (in production, this should be in a database)
USERS = {
    "staff": {"password": "staff123", "role": "staff"},
    "admin": {"password": "admin123", "role": "admin"}
}

def load_fittings_data():
    """Load track fittings data from JSON file"""
    try:
        with open('data/fittings.json', 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        logging.error("Fittings data file not found")
        return {"fittings": []}
    except json.JSONDecodeError:
        logging.error("Error parsing fittings data JSON")
        return {"fittings": []}

def save_fittings_data(data):
    """Save track fittings data to JSON file"""
    try:
        with open('data/fittings.json', 'w') as f:
            json.dump(data, f, indent=2)
        return True
    except Exception as e:
        logging.error(f"Error saving fittings data: {e}")
        return False

@app.route('/')
def index():
    """Main dashboard page"""
    if 'user' not in session:
        return redirect(url_for('login'))
    
    return render_template('index.html', 
                         user=session['user'], 
                         role=session['role'])

@app.route('/login', methods=['GET', 'POST'])
def login():
    """User login page"""
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        
        if username in USERS and USERS[username]['password'] == password:
            session['user'] = username
            session['role'] = USERS[username]['role']
            return redirect(url_for('index'))
        else:
            return render_template('login.html', error="Invalid credentials")
    
    return render_template('login.html')

@app.route('/logout')
def logout():
    """User logout"""
    session.clear()
    return redirect(url_for('login'))

@app.route('/api/search/<product_id>')
def search_product(product_id):
    """API endpoint to search for a specific product by ID"""
    if 'user' not in session:
        return jsonify({"error": "Authentication required"}), 401
    
    data = load_fittings_data()
    
    for fitting in data.get('fittings', []):
        if fitting['product_id'] == product_id:
            return jsonify({"success": True, "fitting": fitting})
    
    return jsonify({"success": False, "error": "Product not found"}), 404

@app.route('/api/fittings', methods=['GET', 'POST'])
def manage_fittings():
    """API endpoint to get all fittings or add a new fitting"""
    if 'user' not in session:
        return jsonify({"error": "Authentication required"}), 401
    
    if request.method == 'GET':
        data = load_fittings_data()
        return jsonify(data)
    
    elif request.method == 'POST':
        if session['role'] != 'admin':
            return jsonify({"error": "Admin access required"}), 403
        
        fitting_data = request.json
        
        # Validate required fields
        required_fields = ['product_id', 'type', 'manufacturing_date', 'supplier', 'location']
        for field in required_fields:
            if field not in fitting_data:
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # Add timestamp
        fitting_data['created_at'] = datetime.now().isoformat()
        if 'maintenance_history' not in fitting_data:
            fitting_data['maintenance_history'] = []
        
        data = load_fittings_data()
        
        # Check if product ID already exists
        for fitting in data.get('fittings', []):
            if fitting['product_id'] == fitting_data['product_id']:
                return jsonify({"error": "Product ID already exists"}), 400
        
        data['fittings'].append(fitting_data)
        
        if save_fittings_data(data):
            return jsonify({"success": True, "message": "Fitting added successfully"})
        else:
            return jsonify({"error": "Failed to save data"}), 500

@app.route('/api/fittings/<product_id>', methods=['PUT'])
def update_fitting(product_id):
    """API endpoint to update an existing fitting"""
    if 'user' not in session:
        return jsonify({"error": "Authentication required"}), 401
    
    if session['role'] != 'admin':
        return jsonify({"error": "Admin access required"}), 403
    
    fitting_data = request.json
    data = load_fittings_data()
    
    for i, fitting in enumerate(data.get('fittings', [])):
        if fitting['product_id'] == product_id:
            # Update fitting data while preserving product_id and created_at
            fitting_data['product_id'] = product_id
            fitting_data['updated_at'] = datetime.now().isoformat()
            if 'created_at' in fitting:
                fitting_data['created_at'] = fitting['created_at']
            
            data['fittings'][i] = fitting_data
            
            if save_fittings_data(data):
                return jsonify({"success": True, "message": "Fitting updated successfully"})
            else:
                return jsonify({"error": "Failed to save data"}), 500
    
    return jsonify({"error": "Product not found"}), 404

if __name__ == '__main__':
    # Create data directory if it doesn't exist
    os.makedirs('data', exist_ok=True)
    app.run(host='0.0.0.0', port=5000, debug=True)
