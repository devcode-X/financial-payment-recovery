import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RecoveryCase } from '../types/recovery';
import { CaseDetailView } from './CaseDetailView';
import { NotFoundView } from './NotFoundView';

interface CaseDetailRouteProps {
  cases: RecoveryCase[];
}

export const CaseDetailRoute: React.FC<CaseDetailRouteProps> = ({ cases }) => {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();

  const matchedCase = cases.find(c => c.record_id === caseId);

  useEffect(() => {
    if (caseId) {
      document.title = `Vasuli — Case ${caseId}`;
    }
  }, [caseId]);

  if (!matchedCase) {
    return (
      <NotFoundView
        title="Audit Case Not Found (404)"
        message="The requested case audit record does not exist in the ingested batch dataset."
        invalidId={caseId}
      />
    );
  }

  return (
    <CaseDetailView
      recoveryCase={matchedCase}
      onBack={() => navigate(-1)}
    />
  );
};

export default CaseDetailRoute;
