#!/usr/bin/env bun

/**
 * Contract Test Runner
 *
 * Runs all contract tests to verify API compliance.
 * These tests SHOULD FAIL until implementation is complete.
 */

console.log('🧪 Running Contract Tests...\n')

const contractTests = [
  'tests/contract/albums-post.test.ts',
  'tests/contract/albums-get.test.ts',
  // Add more contract test files here as they are created
]

let totalPassed = 0
let totalFailed = 0

for (const testFile of contractTests) {
  console.log(`Running: ${testFile}`)

  try {
    const result = await Bun.spawn(['bun', 'test', testFile], {
      stdout: 'pipe',
      stderr: 'pipe',
    })

    const output = await result.text()
    console.log(output)

    // Parse results (simplified)
    const passMatch = output.match(/(\d+) pass/)
    const failMatch = output.match(/(\d+) fail/)

    if (passMatch) totalPassed += Number.parseInt(passMatch[1])
    if (failMatch) totalFailed += Number.parseInt(failMatch[1])
  } catch (error) {
    console.error(`Error running ${testFile}:`, error)
    totalFailed++
  }

  console.log('─'.repeat(50))
}

console.log('\n📊 Contract Test Summary:')
console.log(`✅ Passed: ${totalPassed}`)
console.log(`❌ Failed: ${totalFailed}`)
console.log(`📝 Total:  ${totalPassed + totalFailed}`)

if (totalFailed > 0) {
  console.log('\n⚠️  Failing tests are EXPECTED in TDD Red phase')
  console.log('🔄 Implement endpoints to make tests pass (Green phase)')
}

process.exit(totalFailed > 0 ? 1 : 0)
