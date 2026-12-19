import { useEffect, useRef, useState } from 'react';
import { Play } from '@/components/icons';
import mobileAds, {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  TestIds,
  useRewardedAd,
} from 'react-native-google-mobile-ads';
import { actions } from '@/hooks/use-game';
import { useTheme } from '@/hooks/use-theme';
import { Button, ErrorText, Txt } from './ui';

const adUnit = __DEV__ ? TestIds.REWARDED : 'ca-app-pub-5514039766512542/7014641778';
const options = { requestNonPersonalizedAdsOnly: true };

export default function Video() {
  const t = useTheme();
  const [ready, setReady] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const earned = useRef(false);
  const { status, show, load, earnedReward } = useRewardedAd({
    adUnitId: ready ? adUnit : null,
    requestOptions: options,
  });
  useEffect(() => {
    void AdsConsent.getConsentInfo()
      .then((info) => {
        setPrivacy(
          info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
        );
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (earnedReward && !earned.current) actions.recordAd();
    earned.current = earnedReward;
  }, [earnedReward]);

  const prepare = async (editPrivacy: boolean) => {
    if (busy) return;
    setMessage('');
    setBusy(true);
    setReady(false);
    try {
      const info = editPrivacy ? await AdsConsent.showPrivacyOptionsForm() : await AdsConsent.gatherConsent();
      setPrivacy(info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED);
      if (editPrivacy) return;
      if (!info.canRequestAds) {
        setMessage('Videos are unavailable with the current privacy settings.');
        return;
      }
      await mobileAds().initialize();
      setReady(true);
    } catch {
      setMessage('Couldn’t load the video service. Try again later.');
    } finally {
      setBusy(false);
    }
  };
  const failed = status === 'error' || status === 'no-fill';
  const loading = busy || status === 'loading' || (ready && status === 'idle');
  return (
    <>
      {earnedReward && (
        <Txt color={t.success} weight="bold">
          Thank you for supporting Spy!
        </Txt>
      )}
      <ErrorText>{message || (failed && 'No videos available right now.')}</ErrorText>
      <Button
        icon={Play}
        disabled={loading || status === 'showing'}
        label={
          loading ? 'Loading…' : failed ? 'Try again' : status === 'loaded' ? 'Watch video' : 'Load a video'
        }
        onPress={() => {
          if (!ready) void prepare(false);
          else if (status === 'loaded') show();
          else load();
        }}
      />
      {privacy && (
        <Button
          label="Ad privacy options"
          kind="quiet"
          disabled={busy || status === 'showing'}
          onPress={() => void prepare(true)}
        />
      )}
    </>
  );
}
