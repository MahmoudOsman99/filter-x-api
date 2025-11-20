#!/bin/bash

echo "🔧 Testing AdminActivity association fix..."

# Get admin token
echo "📝 Getting admin token..."
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -d '{"username":"admin","password":"admin123"}' | jq -r '.token')

if [ "$TOKEN" != "null" ] && [ "$TOKEN" != "" ]; then
    echo "✅ Admin login successful"
    
    # Test home screen endpoint
    echo "🏠 Testing home screen endpoint..."
    RESPONSE=$(curl -s -X GET http://localhost:3000/api/v1/home/data \
        -H "Authorization: Bearer $TOKEN")
    
    STATUS=$(echo "$RESPONSE" | jq -r '.status')
    
    if [ "$STATUS" = "success" ]; then
        echo "✅ Home screen endpoint working!"
        echo "📊 Response preview:"
        echo "$RESPONSE" | jq '.data.user.name, .data.dashboard'
        
        # Test notifications endpoint
        echo ""
        echo "🔔 Testing notifications endpoint..."
        NOTIF_RESPONSE=$(curl -s -X GET http://localhost:3000/api/v1/home/notifications \
            -H "Authorization: Bearer $TOKEN")
        
        NOTIF_STATUS=$(echo "$NOTIF_RESPONSE" | jq -r '.status')
        
        if [ "$NOTIF_STATUS" = "success" ]; then
            echo "✅ Notifications endpoint working!"
            echo "📋 Notifications:"
            echo "$NOTIF_RESPONSE" | jq '.data.notifications[]?.title // "No notifications"'
        else
            echo "❌ Notifications endpoint failed"
            echo "$NOTIF_RESPONSE" | jq '.'
        fi
    else
        echo "❌ Home screen endpoint failed"
        echo "$RESPONSE" | jq '.'
    fi
else
    echo "❌ Admin login failed"
fi