#!/bin/bash
set -e
echo "Changing directory to project1/ml..."
cd project1/ml
echo "Installing Python dependencies..."
pip install -r requirements.txt
echo "Starting backend server..."
python server.py
