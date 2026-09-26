import { RecoveryCase, PartitionMetrics, DatasetPartition } from '../types/recovery';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

export function formatCompactINR(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(1)}k`;
  }
  return formatINR(amount);
}

export function computePartitionMetrics(cases: RecoveryCase[]): PartitionMetrics {
  const totalCount = cases.length;
  const totalAtRisk = cases.reduce((acc, c) => acc + c.subscription_amount_inr, 0);
  
  const recoveredCases = cases.filter(c => c.status === 'RECOVERED');
  const recoveredCount = recoveredCases.length;
  const recoveredValue = recoveredCases.reduce((acc, c) => acc + c.subscription_amount_inr, 0);
  
  const inProgressCases = cases.filter(c => c.status === 'IN PROGRESS');
  const inProgressCount = inProgressCases.length;
  const inProgressValue = inProgressCases.reduce((acc, c) => acc + c.subscription_amount_inr, 0);
  
  const haltedCases = cases.filter(c => c.status === 'HALTED');
  const haltedCount = haltedCases.length;
  const haltedValue = haltedCases.reduce((acc, c) => acc + c.subscription_amount_inr, 0);
  
  const exceptionCount = cases.filter(c => c.is_exception && c.exception_type !== 'INTENTIONAL_OVERRIDE').length;

  const recoveryRateByValue = totalAtRisk > 0 ? (recoveredValue / totalAtRisk) * 100 : 0;
  const recoveryRateByCount = totalCount > 0 ? (recoveredCount / totalCount) * 100 : 0;

  return {
    totalCount,
    totalAtRisk,
    recoveredValue,
    recoveredCount,
    recoveryRateByValue,
    recoveryRateByCount,
    inProgressValue,
    inProgressCount,
    haltedValue,
    haltedCount,
    exceptionCount
  };
}

export function filterByPartition(cases: RecoveryCase[], partition: DatasetPartition): RecoveryCase[] {
  if (partition === 'train') {
    return cases.filter(c => c.split === 'train');
  }
  if (partition === 'holdout') {
    return cases.filter(c => c.split === 'holdout');
  }
  return cases;
}

export function getPlainDeclineReason(code: string): string {
  switch (code) {
    case 'INSUFFICIENT_FUNDS':
      return 'insufficient funds';
    case 'CARD_EXPIRED':
      return 'expired card credentials';
    case 'INVALID_CVV':
      return 'invalid CVV verification';
    case 'CARD_BLOCKED':
      return 'card blocked by issuing bank';
    case 'MANDATE_REVOKED':
      return 'mandate authorization revoked by customer';
    case 'ISSUER_DOWN':
      return 'issuing bank downtime / technical outage';
    case 'NETWORK_TIMEOUT':
      return 'network timeout during gateway handshake';
    case 'LIMIT_EXCEEDED':
      return 'transaction debit limit or mandate ceiling exceeded';
    case 'FRAUD_SUSPECTED':
      return 'issuer fraud prevention flag';
    case 'BANK_DECLINED_GENERIC':
      return 'generic bank decline without sub-code';
    default:
      return code.toLowerCase().replace(/_/g, ' ');
  }
}

export function generateDeclineNarrative(recoveryCase: RecoveryCase): string {
  const amountStr = formatINR(recoveryCase.subscription_amount_inr);
  const plainReason = getPlainDeclineReason(recoveryCase.decline_reason_code);
  const retryCount = recoveryCase.retry_count_so_far;
  const retryPhrase =
    retryCount === 0
      ? 'with zero prior retry attempts'
      : retryCount === 1
      ? 'after 1 prior retry attempt'
      : `after ${retryCount} prior retry attempts`;

  return `Payment of ${amountStr} failed — bank reported ${plainReason} ${retryPhrase}.`;
}

export interface ExceptionHighlights {
  largest: RecoveryCase | null;
  mostCommonCode: { code: string; count: number } | null;
  needsHumanCount: number;
  oldest: RecoveryCase | null;
}

export function computeExceptionHighlights(exceptionCases: RecoveryCase[]): ExceptionHighlights {
  if (exceptionCases.length === 0) {
    return {
      largest: null,
      mostCommonCode: null,
      needsHumanCount: 0,
      oldest: null
    };
  }

  // 1. Largest by subscription_amount_inr
  const largest = exceptionCases.reduce((max, c) =>
    c.subscription_amount_inr > (max?.subscription_amount_inr || 0) ? c : max,
    exceptionCases[0]
  );

  // 2. Most common decline_reason_code
  const codeCounts: Record<string, number> = {};
  exceptionCases.forEach(c => {
    codeCounts[c.decline_reason_code] = (codeCounts[c.decline_reason_code] || 0) + 1;
  });
  const sortedCodes = Object.entries(codeCounts).sort((a, b) => b[1] - a[1]);
  const mostCommonCode = sortedCodes.length > 0 ? { code: sortedCodes[0][0], count: sortedCodes[0][1] } : null;

  // 3. Needs a human (final_action === 'escalate_human_review')
  const needsHumanCount = exceptionCases.filter(c => c.final_action === 'escalate_human_review').length;

  // 4. Oldest pattern by failure_timestamp
  const oldest = [...exceptionCases].sort(
    (a, b) => new Date(a.failure_timestamp).getTime() - new Date(b.failure_timestamp).getTime()
  )[0] || null;

  return {
    largest,
    mostCommonCode,
    needsHumanCount,
    oldest
  };
}

