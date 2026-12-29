import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * AgentKnowledgeGraph
 * Decentralized RAG Knowledge Graph Indexer with Automated Query Fee Collection
 */
export class AgentKnowledgeGraph {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  constructor(config: AgentConfig, privateKey: string) {
    if (config === null || typeof config !== "object" || Array.isArray(config)) {
      throw new TypeError("[AgentKnowledgeGraph] config must be a non-null object");
    }
    if (typeof privateKey !== "string" || privateKey.length === 0) {
      throw new TypeError("[AgentKnowledgeGraph] privateKey must be a non-empty string");
    }
    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  public initialize(): void {
    console.log(`[AgentKnowledgeGraph] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
      throw new TypeError("[AgentKnowledgeGraph] payload must be a non-null object");
    }
    if (receipt !== undefined && (receipt === null || typeof receipt !== "object" || Array.isArray(receipt))) {
      throw new TypeError("[AgentKnowledgeGraph] receipt must be a non-null object when provided");
    }

    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const digest = this.computePayloadDigest(payload);

    const record: ExecutionRecord = {
      id,
      status: receipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  public computePayloadDigest(payload: Record<string, unknown>): string {
    if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
      throw new TypeError("[AgentKnowledgeGraph] payload must be a non-null object");
    }
    const payloadStr = JSON.stringify(payload);
    if (payloadStr === undefined || payloadStr.length === 0) {
      throw new TypeError("[AgentKnowledgeGraph] payload must be serializable to a non-empty string");
    }
    // Edge case: an object with no own enumerable properties serializes to "{}".
    // Treat it as non-content so callers cannot mint a digest for an empty payload.
    if (payloadStr === "{}") {
      throw new TypeError("[AgentKnowledgeGraph] payload must contain at least one serializable property");
    }
    return crypto.createHash("sha256").update(payloadStr).digest("hex");
  }

  public getRecord(id: string): ExecutionRecord | undefined {
    if (typeof id !== "string" || id.length === 0) {
      return undefined;
    }
    return this.records.get(id);
  }

  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (rec.status === "VERIFIED") verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }
}
