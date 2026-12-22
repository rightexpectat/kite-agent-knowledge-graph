/**
 * Core Type Definitions for kite-agent-knowledge-graph
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  expiry: number;
}

export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
  timeoutMs: number;
}

export interface ExecutionRecord {
  id: string;
  status: "PENDING" | "VERIFIED" | "FAILED";
  timestamp: number;
  payloadDigest: string;
  receipt?: X402Receipt;
}

const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const NONCE_PATTERN = /^[0-9a-fA-F]{16,}$/;

/**
 * Runtime guard for X402PaymentRequirement payloads received from untrusted
 * callers. Enforces scheme/network literals, positive integer chainId, valid
 * 0x-prefixed addresses, positive bigint amount, hex nonce, and positive
 * finite expiry to prevent malformed payment requirements from reaching
 * settlement logic.
 */
export function isValidX402PaymentRequirement(
  value: unknown
): value is X402PaymentRequirement {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const req = value as Partial<X402PaymentRequirement>;
  if (req.scheme !== "x402") {
    return false;
  }
  if (req.network !== "kite-testnet" && req.network !== "kite-mainnet") {
    return false;
  }
  if (typeof req.chainId !== "number" || !Number.isInteger(req.chainId) || req.chainId <= 0) {
    return false;
  }
  if (typeof req.payee !== "string" || !ADDRESS_PATTERN.test(req.payee)) {
    return false;
  }
  if (typeof req.tokenAddress !== "string" || !ADDRESS_PATTERN.test(req.tokenAddress)) {
    return false;
  }
  if (typeof req.amount !== "bigint" || req.amount <= 0n) {
    return false;
  }
  if (typeof req.nonce !== "string" || !NONCE_PATTERN.test(req.nonce)) {
    return false;
  }
  if (typeof req.expiry !== "number" || !Number.isFinite(req.expiry) || req.expiry <= 0) {
    return false;
  }
  return true;
}

/**
 * Runtime guard for X402Receipt payloads. Validates non-empty receiptId and
 * signature, 0x-prefixed payer/payee addresses, positive bigint amount,
 * positive finite timestamp, and optional non-negative integer blockNumber.
 */
export function isValidX402Receipt(value: unknown): value is X402Receipt {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const receipt = value as Partial<X402Receipt>;
  if (typeof receipt.receiptId !== "string" || receipt.receiptId.length === 0) {
    return false;
  }
  if (typeof receipt.payer !== "string" || !ADDRESS_PATTERN.test(receipt.payer)) {
    return false;
  }
  if (typeof receipt.payee !== "string" || !ADDRESS_PATTERN.test(receipt.payee)) {
    return false;
  }
  if (typeof receipt.amount !== "bigint" || receipt.amount <= 0n) {
    return false;
  }
  if (typeof receipt.signature !== "string" || receipt.signature.length === 0) {
    return false;
  }
  if (typeof receipt.timestamp !== "number" || !Number.isFinite(receipt.timestamp) || receipt.timestamp <= 0) {
    return false;
  }
  if (receipt.blockNumber !== undefined && (typeof receipt.blockNumber !== "number" || !Number.isInteger(receipt.blockNumber) || receipt.blockNumber < 0)) {
    return false;
  }
  return true;
}

/**
 * Assertion wrapper that throws a descriptive error when the payment
 * requirement fails validation. Useful at protocol boundaries where a
 * malformed payload should abort execution immediately.
 */
export function assertValidX402PaymentRequirement(
  value: unknown
): asserts value is X402PaymentRequirement {
  if (!isValidX402PaymentRequirement(value)) {
    throw new Error("Invalid X402PaymentRequirement: malformed or out-of-range fields");
  }
}

/**
 * Assertion wrapper that throws a descriptive error when the receipt fails
 * validation. Useful before persisting or forwarding receipts.
 */
export function assertValidX402Receipt(
  value: unknown
): asserts value is X402Receipt {
  if (!isValidX402Receipt(value)) {
    throw new Error("Invalid X402Receipt: malformed or out-of-range fields");
  }
}
