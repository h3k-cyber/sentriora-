/**
 * Integration Test for SENTRIORA Backend API
 *
 * This test verifies the complete request lifecycle with actual database
 * persistence using synthetic test data in an isolated development environment.
 *
 * Run with: npx tsx tests/integration.test.ts
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wwwtxnijkksfmudyprsn.supabase.co'
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY

interface TestEnquiry {
  id: string
  contactType: string
  fullName: string
  email: string
  company: string
  message: string
  status: string
  created_at: string
  updated_at: string
}

interface TestRequestAccess {
  id: string
  fullName: string
  email: string
  company: string
  role: string
  teamSize: string
  useCase: string
  description: string
  status: string
  created_at: string
  updated_at: string
}

function generateSyntheticEnquiry(): TestEnquiry {
  const timestamp = Date.now()
  return {
    id: `TEST-${timestamp}`,
    contactType: 'general',
    fullName: 'Synthetic Security Tester',
    email: `test-${timestamp}@example.invalid`,
    company: 'Test Security Lab',
    message: 'SYNTHETIC TEST ENQUIRY - Testing database persistence layer.',
    status: 'open',
    created_at: new Date(timestamp).toISOString(),
    updated_at: new Date(timestamp).toISOString()
  }
}

async function testDatabaseConnectivity(): Promise<{ success: boolean; message: string }> {
  if (!SUPABASE_SECRET_KEY) {
    return { success: false, message: 'SUPABASE_SECRET_KEY not configured' }
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/beta_requests?id=eq=test_connectivity_check`, {
      headers: {
        'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
        'apikey': SUPABASE_SECRET_KEY
      }
    })

    if (response.ok || response.status === 400 || response.status === 404) {
      return { success: true, message: 'Database connectivity OK' }
    }

    return { success: false, message: `HTTP ${response.status}` }
  } catch (error) {
    return { success: false, message: `Connection failed: ${String(error)}` }
  }
}

async function testEnquiryPersistence(): Promise<{ success: boolean; message: string; recordId?: string }> {
  if (!SUPABASE_SECRET_KEY) {
    return { success: false, message: 'SUPABASE_SECRET_KEY not configured' }
  }

  const testRecord = generateSyntheticEnquiry()

  try {
    // INSERT
    const insertResponse = await fetch(`${SUPABASE_URL}/rest/v1/enquiries`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
        'apikey': SUPABASE_SECRET_KEY,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(testRecord)
    })

    if (!insertResponse.ok) {
      return { success: false, message: `INSERT FAILED: Status ${insertResponse.status}` }
    }

    const insertedData = await insertResponse.json()
    const insertedRecord = Array.isArray(insertedData) ? insertedData[0] : insertedData

    if (!insertedRecord || !insertedRecord.id) {
      return { success: false, message: 'INSERT returned no ID' }
    }

    // VERIFY by reading back
    const verifyResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/enquiries?id=eq.${testRecord.id}`,
      {
        headers: {
          'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
          'apikey': SUPABASE_SECRET_KEY
        }
      }
    )

    if (!verifyResponse.ok) {
      return { success: false, message: `VERIFY FAILED: Status ${verifyResponse.status}` }
    }

    const verifyData = await verifyResponse.json()
    const foundRecord = Array.isArray(verifyData) ? verifyData[0] : verifyData

    if (!foundRecord) {
      return { success: false, message: 'Record not found after insert' }
    }

    return {
      success: true,
      message: `SUCCESS: Enquiry stored and verified with ID ${insertedRecord.id}`,
      recordId: insertedRecord.id
    }
  } catch (error) {
    return { success: false, message: `Exception: ${String(error)}` }
  }
}

// Run tests
console.log('='.repeat(60))
console.log('SENTRIORA Backend Integration Tests')
console.log('='.repeat(60))
console.log()

async function runTests() {
  console.log('Test 1: Database Connectivity')
  const connResult = await testDatabaseConnectivity()
  console.log(`  Result: ${connResult.success ? 'PASS' : 'FAIL'}`)
  console.log(`  Message: ${connResult.message}`)
  console.log()

  if (!connResult.success) {
    console.log('Early exit - database not reachable')
    process.exit(1)
  }

  console.log('Test 2: Enquiry Persistence')
  const enquiryResult = await testEnquiryPersistence()
  console.log(`  Result: ${enquiryResult.success ? 'PASS' : 'FAIL'}`)
  console.log(`  Message: ${enquiryResult.message}`)
  console.log()

  console.log('='.repeat(60))
  console.log(`OVERALL: ${enquiryResult.success ? 'TESTS PASSED' : 'TESTS FAILED'}`)
  console.log('='.repeat(60))

  process.exit(enquiryResult.success ? 0 : 1)
}

runTests().catch(error => {
  console.error('Test runner error:', error)
  process.exit(1)
})