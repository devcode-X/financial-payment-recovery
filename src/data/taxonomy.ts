import { DeclineReasonCode } from '../types/recovery';

export interface DeclineTaxonomyItem {
  code: DeclineReasonCode;
  category: 'funds' | 'instrument' | 'mandate' | 'technical' | 'risk' | 'unknown';
  label: string;
  notes: string;
}

export const DECLINE_TAXONOMY: Record<DeclineReasonCode, DeclineTaxonomyItem> = {
  INSUFFICIENT_FUNDS: {
    code: 'INSUFFICIENT_FUNDS',
    category: 'funds',
    label: 'Insufficient Funds',
    notes: 'Often recoverable with a scheduled retry (e.g. after salary date)'
  },
  LIMIT_EXCEEDED: {
    code: 'LIMIT_EXCEEDED',
    category: 'funds',
    label: 'Limit Exceeded',
    notes: 'Recurring transaction ceiling or daily limit exceeded; retry or split'
  },
  CARD_EXPIRED: {
    code: 'CARD_EXPIRED',
    category: 'instrument',
    label: 'Card Expired',
    notes: 'Needs the customer to update their payment method'
  },
  INVALID_CVV: {
    code: 'INVALID_CVV',
    category: 'instrument',
    label: 'Invalid CVV',
    notes: 'Needs the customer to re-enter or update details'
  },
  CARD_BLOCKED: {
    code: 'CARD_BLOCKED',
    category: 'instrument',
    label: 'Card Blocked',
    notes: 'Usually not recoverable via automated retry'
  },
  MANDATE_REVOKED: {
    code: 'MANDATE_REVOKED',
    category: 'mandate',
    label: 'Mandate Revoked',
    notes: 'NACH/UPI Autopay mandate needs re-authorization'
  },
  ISSUER_DOWN: {
    code: 'ISSUER_DOWN',
    category: 'technical',
    label: 'Issuer Down',
    notes: 'Transient core banking failure; immediate retry often works'
  },
  NETWORK_TIMEOUT: {
    code: 'NETWORK_TIMEOUT',
    category: 'technical',
    label: 'Network Timeout',
    notes: 'Transient gateway switch timeout; immediate retry often works'
  },
  FRAUD_SUSPECTED: {
    code: 'FRAUD_SUSPECTED',
    category: 'risk',
    label: 'Fraud Suspected',
    notes: 'Risk flag; should be escalated to human review, not auto-retried'
  },
  BANK_DECLINED_GENERIC: {
    code: 'BANK_DECLINED_GENERIC',
    category: 'unknown',
    label: 'Bank Declined Generic',
    notes: 'Ambiguous decline; requires historical heuristic diagnosis'
  }
};
