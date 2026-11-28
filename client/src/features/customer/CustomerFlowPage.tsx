import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/PageState';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { SKIPPED_CHECK, checkPhoto, type CapturedPhoto, type PhotoCheck } from './camera/photo';
import { CustomerLayout } from './CustomerLayout';
import { checkLink, resetSubmission, submitSelfie } from './customerSlice';
import { CameraStep } from './steps/CameraStep';
import { LinkProblemStep } from './steps/LinkProblemStep';
import { PhotoResultStep } from './steps/PhotoResultStep';
import { SuccessStep } from './steps/SuccessStep';
import { WelcomeStep } from './steps/WelcomeStep';

type Step = 'welcome' | 'camera' | 'result';

const PROGRESS_INDEX: Record<Step, number> = { welcome: 0, camera: 1, result: 2 };

interface Shot {
  photo: CapturedPhoto;
  check: PhotoCheck | null;
}

export function CustomerFlowPage() {
  const { token = '' } = useParams();
  const dispatch = useAppDispatch();
  const { link, submission } = useAppSelector((state) => state.customer);
  const [step, setStep] = useState<Step>('welcome');
  const [shot, setShot] = useState<Shot | null>(null);
  const attempts = useRef(0);

  const loadLink = useCallback(() => void dispatch(checkLink(token)), [dispatch, token]);
  useEffect(loadLink, [loadLink]);

  const photoUrl = shot?.photo.url;
  useEffect(
    () => () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    },
    [photoUrl],
  );

  const showPhoto = (photo: CapturedPhoto, knownCheck: PhotoCheck | null = null) => {
    dispatch(resetSubmission());
    setShot({ photo, check: knownCheck });
    setStep('result');
    if (knownCheck) return;
    checkPhoto(photo.canvas)
      .catch(() => SKIPPED_CHECK)
      .then((check) =>
        setShot((current) => (current?.photo === photo ? { photo, check } : current)),
      );
  };

  const handleAttempt = () => {
    attempts.current += 1;
  };

  const handleRetake = () => {
    dispatch(resetSubmission());
    setShot(null);
    setStep('camera');
  };

  const handleSend = () => {
    if (!shot?.check) return;
    void dispatch(
      submitSelfie({
        token,
        photo: shot.photo.blob,
        faceCount: shot.check.faceCount,
        faceScore: shot.check.faceScore,
        faceCovered: shot.check.faceCovered,
        attempts: attempts.current,
      }),
    );
  };

  const renderContent = () => {
    if (link.problem) return <LinkProblemStep problem={link.problem} />;
    if (link.status === 'idle' || link.status === 'loading') {
      return <LoadingState label="Checking your link…" />;
    }
    if (link.status === 'failed') {
      return (
        <ErrorState
          title="We couldn't open your link"
          message={link.error?.message ?? 'Please try again.'}
          onRetry={loadLink}
        />
      );
    }
    if (submission.reference) return <SuccessStep reference={submission.reference} />;
    if (step === 'camera') {
      return <CameraStep onAttempt={handleAttempt} onCapture={showPhoto} />;
    }
    if (step === 'result' && shot) {
      const serverIssues = submission.serverIssues.length ? submission.serverIssues : null;
      return (
        <PhotoResultStep
          photo={shot.photo}
          onCrop={(photo) => showPhoto(photo)}
          issues={serverIssues ?? shot.check?.issues ?? null}
          sending={submission.status === 'loading'}
          sendError={serverIssues ? null : (submission.error?.message ?? null)}
          onRetake={handleRetake}
          onSend={handleSend}
        />
      );
    }
    return <WelcomeStep firstName={link.firstName ?? ''} onStart={() => setStep('camera')} />;
  };

  const showProgress = link.status === 'succeeded' && !link.problem && !submission.reference;

  return (
    <CustomerLayout step={showProgress ? PROGRESS_INDEX[step] : null}>
      {renderContent()}
    </CustomerLayout>
  );
}
