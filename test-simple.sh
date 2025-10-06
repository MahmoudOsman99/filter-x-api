#!/bin/bash

echo "🧪 Testing Notification System..."

# Test admin login
echo "📝 Testing admin login..."
ADMIN_TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -d '{"username":"admin","password":"admin123"}' | jq -r '.token')

if [ "$ADMIN_TOKEN" != "null" ] && [ "$ADMIN_TOKEN" != "" ]; then
    echo "✅ Admin login successful"
    
    # Test admin home screen
    echo "📱 Testing admin home screen..."
    curl -s -X GET http://localhost:3000/api/v1/home/data \
        -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'
    
    echo ""
    
    # Test admin notifications
    echo "🔔 Testing admin notifications..."
    curl -s -X GET http://localhost:3000/api/v1/home/notifications \
        -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'
    
else
    echo "❌ Admin login failed"
fi