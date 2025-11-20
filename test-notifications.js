const axios = require('axios');

const testNotifications = async () => {
  try {
    console.log('🧪 Testing Notification System...\n');

    // First login as admin
    console.log('📝 Logging in as admin...');
    const adminLogin = await axios.post('http://localhost:3000/api/v1/auth/login', {
      username: 'admin',
      password: 'admin123'
    });
    
    const adminToken = adminLogin.data.token;
    console.log('✅ Admin login successful\n');

    // Test admin notifications
    console.log('📋 Testing admin notifications...');
    const adminNotifications = await axios.get('http://localhost:3000/api/v1/home/notifications', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    
    console.log('✅ Admin notifications response:');
    console.log(JSON.stringify(adminNotifications.data, null, 2));
    console.log('\n');

    // Login as technician
    console.log('📝 Logging in as technician...');
    const techLogin = await axios.post('http://localhost:3000/api/v1/auth/login', {
      username: 'tech1',
      password: 'tech123'
    });
    
    const techToken = techLogin.data.token;
    console.log('✅ Technician login successful\n');

    // Test technician notifications
    console.log('📋 Testing technician notifications...');
    const techNotifications = await axios.get('http://localhost:3000/api/v1/home/notifications', {
      headers: { Authorization: `Bearer ${techToken}` }
    });
    
    console.log('✅ Technician notifications response:');
    console.log(JSON.stringify(techNotifications.data, null, 2));
    console.log('\n');

    // Login as client
    console.log('📝 Logging in as client...');
    const clientLogin = await axios.post('http://localhost:3000/api/v1/auth/login', {
      username: 'client1',
      password: 'client123'
    });
    
    const clientToken = clientLogin.data.token;
    console.log('✅ Client login successful\n');

    // Test client notifications
    console.log('📋 Testing client notifications...');
    const clientNotifications = await axios.get('http://localhost:3000/api/v1/home/notifications', {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    
    console.log('✅ Client notifications response:');
    console.log(JSON.stringify(clientNotifications.data, null, 2));

    console.log('\n🎉 All notification tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    console.error('Full error:', error);
  }
};

testNotifications();