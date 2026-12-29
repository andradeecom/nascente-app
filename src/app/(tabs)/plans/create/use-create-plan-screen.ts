import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import NetInfo from '@react-native-community/netinfo';
import { useGenerateAiPlan, useIsPro, useProGate, useSaveAiPlan } from '@/hooks';
import { useReaderStore } from '@/stores/reader';
import { getBookName } from '@/services/bible';
import { useTranslate } from '@/i18n';
import {
  AI_PLAN_MAX_DAYS,
  AI_PLAN_MIN_DAYS,
  daysUntilReset,
  isAiPlanQuotaError,
  type AiPlanPreview,
} from '@/types/ai-plan';
import { isPlanLimitError } from '@/types/subscription';

const DEFAULT_DAYS = 7;

const TOPIC_INPUT_LINE_HEIGHT = 22;
const TOPIC_INPUT_VERTICAL_PADDING = 40;
const TOPIC_INPUT_MIN_HEIGHT = TOPIC_INPUT_VERTICAL_PADDING + TOPIC_INPUT_LINE_HEIGHT * 2;
const TOPIC_INPUT_MAX_HEIGHT = TOPIC_INPUT_VERTICAL_PADDING + TOPIC_INPUT_LINE_HEIGHT * 4;

type Step = 'input' | 'preview';

export type PreviewDayVm = { day: number; label: string };

type Notice = { title: string; message: string };

export default function useCreatePlanScreen() {
  const router = useRouter();
  const translate = useTranslate();
  const generate = useGenerateAiPlan();
  const save = useSaveAiPlan();
  const isPro = useIsPro();
  const { openPro, requiresAccount } = useProGate();
  const translationId = useReaderStore((s) => s.translationId);

  const generatingRef = useRef(false);
  const [checkingNetwork, setCheckingNetwork] = useState(false);
  const [step, setStep] = useState<Step>('input');
  const [topic, setTopic] = useState('');
  const [inputHeight, setInputHeight] = useState(TOPIC_INPUT_MIN_HEIGHT);
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [preview, setPreview] = useState<AiPlanPreview | null>(null);
  const [previewDays, setPreviewDays] = useState<PreviewDayVm[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);

  const canGenerate = topic.trim().length > 0 && !generate.isPending && !checkingNetwork;

  const handleSelectExample = useCallback((example: string) => {
    setTopic(example);
  }, []);

  const handleInputContentSize = useCallback((height: number) => {
    setInputHeight(Math.min(TOPIC_INPUT_MAX_HEIGHT, Math.max(TOPIC_INPUT_MIN_HEIGHT, height)));
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!isPro) {
      openPro('plans_tab');
      return;
    }
    const trimmed = topic.trim();
    if (!trimmed || generate.isPending || generatingRef.current) return;
    generatingRef.current = true;
    setCheckingNetwork(true);
    try {
      const network = await NetInfo.fetch();
      if (network.isConnected === false || network.isInternetReachable === false) {
        Toast.show({ type: 'error', text1: translate('aiPlan.errors.offline') });
        return;
      }
      setCheckingNetwork(false);
      const result = await generate.mutateAsync({ topic: trimmed, days });

      const bookIds = [...new Set(result.days.map((d) => d.book_id))];
      const nameByBook: Record<number, string> = {};
      await Promise.all(
        bookIds.map(async (id) => {
          nameByBook[id] = await getBookName(translationId, id);
        })
      );
      const vms: PreviewDayVm[] = result.days.map((d) => {
        const chapters = d.chapter_end > d.chapter_start ? `${d.chapter_start}-${d.chapter_end}` : `${d.chapter_start}`;
        return { day: d.day, label: `${nameByBook[d.book_id] || ''} ${chapters}`.trim() };
      });

      setPreview(result);
      setPreviewDays(vms);
      setStep('preview');
    } catch (error) {
      if (isAiPlanQuotaError(error)) {
        const remaining = daysUntilReset(error.resetAt);
        setNotice({
          title: translate('aiPlan.quota.title'),
          message: translate('aiPlan.quota.message', { count: remaining }),
        });
      } else {
        Toast.show({ type: 'error', text1: translate('aiPlan.errors.generateFailed') });
      }
    } finally {
      generatingRef.current = false;
      setCheckingNetwork(false);
    }
  }, [topic, days, generate, translationId, translate, isPro, openPro]);

  const handleBackToInput = useCallback(() => {
    setStep('input');
    setPreview(null);
    setPreviewDays([]);
  }, []);

  const handleSave = useCallback(async () => {
    if (!preview) return;
    try {
      const plan = await save.mutateAsync(preview);
      Toast.show({ type: 'success', text1: translate('aiPlan.saved') });
      router.replace(`/(tabs)/plans/${plan.id}`);
    } catch (error) {
      if (isPlanLimitError(error)) {
        setNotice({
          title: translate('aiPlan.planCap.title'),
          message: translate('aiPlan.planCap.message', { count: error.limit }),
        });
      } else {
        Toast.show({ type: 'error', text1: translate('aiPlan.errors.saveFailed') });
      }
    }
  }, [preview, save, router, translate]);

  const handleUpgrade = useCallback(() => openPro('plans_tab'), [openPro]);

  return {
    translate,
    isPro,
    proRequiresAccount: requiresAccount,
    handleUpgrade,
    step,
    topic,
    setTopic,
    inputHeight,
    handleInputContentSize,
    days,
    setDays,
    minDays: AI_PLAN_MIN_DAYS,
    maxDays: AI_PLAN_MAX_DAYS,
    canGenerate,
    generating: generate.isPending || checkingNetwork,
    saving: save.isPending,
    preview,
    previewDays,
    handleSelectExample,
    handleGenerate,
    handleBackToInput,
    handleSave,
    notice,
    closeNotice: () => setNotice(null),
  };
}
