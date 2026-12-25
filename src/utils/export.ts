import Papa from 'papaparse';
import { RecoveryCase } from '../types/recovery';

export function exportCasesToCSV(cases: RecoveryCase[], filename = 'vasuli_audit_manifest.csv'): void {
  const headers = [
    'record_id',
    'customer_id',
    'split',
    'status',
    'subscription_amount_inr',
    'decline_reason_code',
    'true_best_action',
    'true_is_recoverable',
    'true_recovery_probability',
    'true_recovered_amount_inr',
    'true_days_to_recovery',
    'account_status',
    'tenure_months',
    'past_successful_payments',
    'past_failed_payments',
    'retry_count_so_far',
    'failure_timestamp'
  ];

  const rows = cases.map(c => [
    c.record_id,
    c.customer_id,
    c.split,
    c.status,
    c.subscription_amount_inr,
    c.decline_reason_code,
    c.true_best_action,
    c.true_is_recoverable,
    c.true_recovery_probability,
    c.true_recovered_amount_inr,
    c.true_days_to_recovery ?? '',
    c.account_status,
    c.tenure_months,
    c.past_successful_payments,
    c.past_failed_payments,
    c.retry_count_so_far,
    c.failure_timestamp
  ]);

  const csvContent = Papa.unparse({ fields: headers, data: rows }, {
    escapeFormulae: /^[\s]*[=+@-]|^[\t\r]/,
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCasesToJSON(cases: RecoveryCase[], filename = 'vasuli_audit_ledger.json'): void {
  const jsonString = JSON.stringify(cases, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
