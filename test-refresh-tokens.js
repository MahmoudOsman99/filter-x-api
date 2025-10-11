const axios = require('axios');

// Configuration
const BASE_URL = 'http://localhost:3000/api/v1';
const TEST_USER = {
  username: 'refresh_test_user',
  email: 'refresh_test@example.com',
  password: 'testpassword123',
  full_name: 'Refresh Test User',
  role: 'employee'
};

let authTokens = {
  accessToken: null,
  refreshToken: null
};

// Helper function for making authenticated requests
const makeRequest = async (method, url, data = null, useToken = true) => {
  try {
    const config = {
      method,
      url: `${BASE_URL}${url}`,
      headers: {}
    };

    if (useToken && authTokens.accessToken) {
      config.headers.Authorization = `Bearer ${authTokens.accessToken}`;
    }

    if (data) {
      config.data = data;
      config.headers['Content-Type'] = 'application/json';
    }

    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
      status: error.response?.status || 500
    };
  }
};

// Test functions
const testSignup = async () => {
  console.log('\n🧪 Testing User Signup...');
  const result = await makeRequest('POST', '/auth/signup', TEST_USER, false);
  
  if (result.success) {
    authTokens.accessToken = result.data.token;
    authTokens.refreshToken = result.data.refreshToken;
    console.log('✅ Signup successful');
    console.log(`   Access Token (first 20 chars): ${authTokens.accessToken?.substring(0, 20)}...`);
    console.log(`   Refresh Token (first 20 chars): ${authTokens.refreshToken?.substring(0, 20)}...`);
    return true;
  } else {
    console.log('❌ Signup failed:', result.error.message);
    return false;
  }
};

const testLogin = async () => {
  console.log('\n🧪 Testing User Login...');
  const result = await makeRequest('POST', '/auth/login', {
    email: TEST_USER.email,
    password: TEST_USER.password
  }, false);
  
  if (result.success) {
    authTokens.accessToken = result.data.token;
    authTokens.refreshToken = result.data.refreshToken;
    console.log('✅ Login successful');
    console.log(`   Access Token (first 20 chars): ${authTokens.accessToken?.substring(0, 20)}...`);
    console.log(`   Refresh Token (first 20 chars): ${authTokens.refreshToken?.substring(0, 20)}...`);
    return true;
  } else {
    console.log('❌ Login failed:', result.error.message);
    return false;
  }
};

const testProtectedRoute = async () => {
  console.log('\n🧪 Testing Protected Route Access...');
  const result = await makeRequest('GET', '/auth/me');
  
  if (result.success) {
    console.log('✅ Protected route access successful');
    console.log(`   User: ${result.data.data.user.full_name} (${result.data.data.user.role})`);
    return true;
  } else {
    console.log('❌ Protected route access failed:', result.error.message);
    return false;
  }
};

const testRefreshToken = async () => {
  console.log('\n🧪 Testing Token Refresh...');
  const result = await makeRequest('POST', '/auth/refresh-token', {
    refreshToken: authTokens.refreshToken
  }, false);
  
  if (result.success) {
    const oldAccessToken = authTokens.accessToken;
    authTokens.accessToken = result.data.token;
    authTokens.refreshToken = result.data.refreshToken;
    
    console.log('✅ Token refresh successful');
    console.log(`   New Access Token (first 20 chars): ${authTokens.accessToken?.substring(0, 20)}...`);
    console.log(`   Token changed: ${oldAccessToken !== authTokens.accessToken ? 'Yes' : 'No'}`);
    return true;
  } else {
    console.log('❌ Token refresh failed:', result.error.message);
    return false;
  }
};

const testInvalidRefreshToken = async () => {
  console.log('\n🧪 Testing Invalid Refresh Token...');
  const result = await makeRequest('POST', '/auth/refresh-token', {
    refreshToken: 'invalid_refresh_token_123'
  }, false);
  
  if (!result.success && result.status === 401) {
    console.log('✅ Invalid refresh token correctly rejected');
    return true;
  } else {
    console.log('❌ Invalid refresh token should have been rejected');
    return false;
  }
};

const testTokenRevocation = async () => {
  console.log('\n🧪 Testing Token Revocation...');
  const tokenToRevoke = authTokens.refreshToken;
  
  const result = await makeRequest('POST', '/auth/revoke-token', {
    refreshToken: tokenToRevoke
  }, false);
  
  if (result.success) {
    console.log('✅ Token revocation successful');
    
    // Try to use the revoked token
    const refreshResult = await makeRequest('POST', '/auth/refresh-token', {
      refreshToken: tokenToRevoke
    }, false);
    
    if (!refreshResult.success) {
      console.log('✅ Revoked token correctly rejected for refresh');
      return true;
    } else {
      console.log('❌ Revoked token should not work for refresh');
      return false;
    }
  } else {
    console.log('❌ Token revocation failed:', result.error.message);
    return false;
  }
};

const testRevokeAllTokens = async () => {
  console.log('\n🧪 Testing Revoke All Tokens...');
  
  // First login again to get fresh tokens
  await testLogin();
  
  const result = await makeRequest('POST', '/auth/revoke-all-tokens', {});
  
  if (result.success) {
    console.log('✅ Revoke all tokens successful');
    return true;
  } else {
    console.log('❌ Revoke all tokens failed:', result.error.message);
    return false;
  }
};

const testSecureLogout = async () => {
  console.log('\n🧪 Testing Secure Logout...');
  
  // First login again to get fresh tokens
  await testLogin();
  
  const result = await makeRequest('POST', '/auth/logout-secure', {
    refreshToken: authTokens.refreshToken
  });
  
  if (result.success) {
    console.log('✅ Secure logout successful');
    
    // Try to use the token after logout
    const protectedResult = await makeRequest('GET', '/auth/me');
    if (!protectedResult.success) {
      console.log('✅ Access correctly denied after logout');
      return true;
    } else {
      console.log('❌ Access should be denied after logout');
      return false;
    }
  } else {
    console.log('❌ Secure logout failed:', result.error.message);
    return false;
  }
};

const testTokenCleanup = async () => {
  console.log('\n🧪 Testing Token Cleanup...');
  
  // Login again to get a valid token for the admin action
  await testLogin();
  
  const result = await makeRequest('POST', '/auth/cleanup-tokens', {});
  
  if (result.success) {
    console.log('✅ Token cleanup successful');
    console.log(`   Message: ${result.data.message}`);
    return true;
  } else {
    console.log('❌ Token cleanup failed:', result.error.message);
    return false;
  }
};

const cleanup = async () => {
  console.log('\n🧹 Cleaning up test data...');
  // In a real scenario, you might want to delete the test user
  // For now, we'll just clear our tokens
  authTokens.accessToken = null;
  authTokens.refreshToken = null;
  console.log('✅ Cleanup completed');
};

// Main test runner
const runTests = async () => {
  console.log('🚀 Starting Refresh Token System Tests');
  console.log('=====================================');
  
  const tests = [
    { name: 'Signup', fn: testSignup },
    { name: 'Protected Route Access', fn: testProtectedRoute },
    { name: 'Token Refresh', fn: testRefreshToken },
    { name: 'Invalid Refresh Token', fn: testInvalidRefreshToken },
    { name: 'Token Revocation', fn: testTokenRevocation },
    { name: 'Revoke All Tokens', fn: testRevokeAllTokens },
    { name: 'Secure Logout', fn: testSecureLogout },
    { name: 'Token Cleanup', fn: testTokenCleanup }
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    try {
      const result = await test.fn();
      if (result) {
        passed++;
      } else {
        failed++;
      }
    } catch (error) {
      console.log(`❌ ${test.name} threw an error:`, error.message);
      failed++;
    }
    
    // Small delay between tests
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  await cleanup();
  
  console.log('\n📊 Test Results');
  console.log('================');
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`🔢 Total: ${passed + failed}`);
  
  if (failed === 0) {
    console.log('\n🎉 All tests passed! Refresh token system is working correctly.');
  } else {
    console.log(`\n⚠️  ${failed} test(s) failed. Please check the implementation.`);
  }
};

// Check if server is running and start tests
const checkServerAndRun = async () => {
  try {
    const response = await axios.get(`${BASE_URL}/auth/me`);
    // If we get here without auth, that's expected (401)
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.log('❌ Server is not running. Please start the server with: npm start');
      process.exit(1);
    }
  }
  
  await runTests();
};

// Run the tests
checkServerAndRun().catch(console.error);