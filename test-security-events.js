const { sequelize } = require('./models');
const { SecurityEvent, User } = require('./models');

async function testSecurityEvents() {
  try {
    console.log('🔐 Testing SecurityEvent system...\n');

    // Test 1: Create a test security event
    console.log('1. Creating test security event...');
    const testEvent = await SecurityEvent.create({
      event_type: 'unauthorized_access',
      severity: 'high',
      description: 'Test unauthorized access attempt',
      ip_address: '192.168.1.100',
      user_agent: 'Test Agent',
      metadata: {
        endpoint: '/admin/test',
        method: 'GET',
        suspicious_patterns: ['test_pattern']
      },
      user_id: null // No user associated with this event
    });
    console.log('✅ Security event created:', testEvent.id);

    // Test 2: Check if event is critical
    console.log('\n2. Testing critical event detection...');
    const isCritical = testEvent.isCritical();
    console.log('✅ Is critical event:', isCritical);

    // Test 3: Get security stats
    console.log('\n3. Getting security statistics...');
    const stats = await SecurityEvent.getSecurityStats();
    console.log('✅ Security stats:', JSON.stringify(stats, null, 2));

    // Test 4: Find critical events
    console.log('\n4. Finding critical events...');
    const criticalEvents = await SecurityEvent.findCriticalEvents();
    console.log('✅ Critical events found:', criticalEvents.length);

    // Test 5: Resolve the test event
    console.log('\n5. Resolving test event...');
    await testEvent.resolve(null, 'Test resolution - automated test');
    console.log('✅ Event resolved:', testEvent.is_resolved);

    // Test 6: Mark as false positive
    console.log('\n6. Testing false positive marking...');
    const falsePositiveEvent = await SecurityEvent.create({
      event_type: 'suspicious_user_agent',
      severity: 'medium',
      description: 'Test false positive',
      ip_address: '192.168.1.101',
      user_agent: 'Test Agent 2'
    });
    
    await falsePositiveEvent.markAsFalsePositive(null, 'Test false positive marking');
    console.log('✅ False positive marked:', falsePositiveEvent.is_false_positive);

    // Test 7: Cleanup test events
    console.log('\n7. Cleaning up test events...');
    await SecurityEvent.destroy({
      where: {
        id: [testEvent.id, falsePositiveEvent.id]
      }
    });
    console.log('✅ Test events cleaned up');

    console.log('\n🎉 All SecurityEvent tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error.stack);
  } finally {
    await sequelize.close();
  }
}

// Run the test
testSecurityEvents();