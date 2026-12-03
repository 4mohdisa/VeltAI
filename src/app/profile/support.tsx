// E10 · Support
// Email support, FAQ link, app version, and a feedback textarea that goes to the
// team. Lume has NO in-app rating/review prompts at all (no SKStoreReview).
import { useRef, useState } from "react";
import { Linking } from "react-native";
import { useTranslation } from "react-i18next";

import { Screen } from "@/components/navigation/Screen";
import { SettingsList } from "@/components/display/SettingsList";
import { Button } from "@/components/forms/Button";
import { TextField } from "@/components/forms/TextField";
import { showToast } from "@/components/display/toastStore";
import { VERSION_LABEL } from "@/lib/appVersion";
import { SUPPORT_EMAIL } from "@/lib/config/support";
import { space } from "@/lib/design/tokens";

export default function SupportScreen() {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState("");

  // Feedback goes out as a real email — the compose sheet is the send action;
  // no fake "sent" confirmation for text that went nowhere.
  const mailFailed = () =>
    showToast({
      message: t("support.mailError", { email: SUPPORT_EMAIL }),
      tone: "error",
    });

  // A second tap before the mail app answers would open a second compose sheet.
  const opening = useRef(false);
  const openMail = (url: string, opened?: () => void) => {
    if (opening.current) return;
    opening.current = true;
    Linking.openURL(url)
      .then(opened)
      .catch(mailFailed)
      .finally(() => {
        opening.current = false;
      });
  };

  const sendFeedback = () =>
    openMail(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t("support.mailSubject"))}&body=${encodeURIComponent(feedback)}`,
      () => setFeedback(""),
    );

  return (
    <Screen
      variant="floating"
      eyebrow={t("settings.supportEyebrow")}
      title={t("settings.support")}
      showBack
      contentStyle={{ gap: space.xl }}
    >
      <SettingsList
        rows={[
          {
            icon: "mail-outline",
            label: t("support.emailSupport"),
            value: SUPPORT_EMAIL,
            onPress: () => openMail(`mailto:${SUPPORT_EMAIL}`),
          },
          {
            icon: "information-circle-outline",
            label: t("support.appVersion"),
            value: VERSION_LABEL,
            kind: "plain",
          },
        ]}
      />

      <TextField
        label={t("support.sendFeedback")}
        placeholder={t("support.feedbackPlaceholder")}
        value={feedback}
        onChangeText={setFeedback}
        multiline
      />
      <Button
        title={t("support.sendFeedback")}
        disabled={feedback.trim().length === 0}
        onPress={sendFeedback}
      />
    </Screen>
  );
}
