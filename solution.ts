/**
 * Token Bucket Rate Limiter - The Jam Challenge
 * Bounty: 4 USDC
 * 
 * Classic token bucket implementation with O(1) allow() check.
 * Thread-safe via lazy token refill calculation.
 */

class RateLimiter {
  private maxTokens: number;
  private refillRate: number; // tokens per second
  private tokens: number;
  private lastRefill: number;

  constructor(maxTokens: number, refillRate: number) {
    this.maxTokens = maxTokens;
    this.refillRate = refillRate;
    this.tokens = maxTokens; // Start with full bucket
    this.lastRefill = Date.now();
  }

  /**
   * Refills tokens based on elapsed time.
   * Lazy calculation - only computed when needed.
   */
  private refill(): void {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000; // Convert to seconds
    const tokensToAdd = elapsed * this.refillRate;
    
    this.tokens = Math.min(this.maxTokens, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }

  /**
   * Checks if a request is allowed and consumes a token if so.
   * O(1) time complexity.
   * @returns true if request allowed, false if rate limited
   */
  allow(): boolean {
    this.refill();
    
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return true;
    }
    
    return false;
  }

  /**
   * Returns current available tokens (after refill calculation).
   */
  getTokens(): number {
    this.refill();
    return this.tokens;
  }

  /**
   * Returns time until next token is available (in ms).
   * Useful for retry-after headers.
   */
  getWaitTime(): number {
    if (this.tokens >= 1) return 0;
    const tokensNeeded = 1 - this.tokens;
    return Math.ceil((tokensNeeded / this.refillRate) * 1000);
  }
}

// Test helper
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function runTests() {
  console.log("Testing RateLimiter:\n");

  // Test 1: Basic rate limiting
  const limiter = new RateLimiter(10, 1);
  
  console.log("Test 1: Allow first 10 requests");
  let passed = true;
  for (let i = 0; i < 10; i++) {
    if (!limiter.allow()) {
      passed = false;
      break;
    }
  }
  console.log(`  ${passed ? '✅ PASS' : '❌ FAIL'}`);

  // Test 2: 11th request should be denied
  console.log("Test 2: 11th request denied");
  console.log(`  ${limiter.allow() === false ? '✅ PASS' : '❌ FAIL'}`);

  // Test 3: After waiting, should allow more
  console.log("Test 3: Refill after 1 second");
  await sleep(1100); // Wait slightly more than 1 second
  console.log(`  ${limiter.allow() === true ? '✅ PASS' : '❌ FAIL'}`);

  // Test 4: Tokens don't exceed max
  console.log("Test 4: Tokens capped at max");
  const limiter2 = new RateLimiter(5, 100); // Fast refill
  await sleep(100);
  console.log(`  ${limiter2.getTokens() <= 5 ? '✅ PASS' : '❌ FAIL'} (tokens: ${limiter2.getTokens()})`);

  // Test 5: Zero refill rate
  console.log("Test 5: Zero refill rate");
  const limiter3 = new RateLimiter(3, 0);
  limiter3.allow();
  limiter3.allow();
  limiter3.allow();
  await sleep(100);
  console.log(`  ${limiter3.allow() === false ? '✅ PASS' : '❌ FAIL'}`);

  // Test 6: Fractional tokens
  console.log("Test 6: Fractional token accumulation");
  const limiter4 = new RateLimiter(10, 2); // 2 tokens/sec
  for (let i = 0; i < 10; i++) limiter4.allow(); // Drain
  await sleep(250); // Should have ~0.5 tokens
  console.log(`  ${limiter4.allow() === false ? '✅ PASS' : '❌ FAIL'} (not enough tokens yet)`);
  await sleep(300); // Now should have ~1+ token
  console.log(`  ${limiter4.allow() === true ? '✅ PASS' : '❌ FAIL'} (enough tokens now)`);
}

runTests();

export { RateLimiter };
