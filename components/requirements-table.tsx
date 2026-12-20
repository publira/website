import { getMessages } from "#i18n/server";

const requirements = [
  { key: "proxy", required: true },
  { key: "postgres", required: true },
  { key: "cache", required: true },
  { key: "storage", required: true },
  { key: "smtp", required: true },
  { key: "search", required: false },
  { key: "payments", required: false },
  { key: "inboundEmail", required: false },
  { key: "googleTag", required: false },
  { key: "firebase", required: false },
  { key: "openTelemetry", required: false },
] as const;

export const RequirementsTable = async () => {
  const t = await getMessages();

  return (
    <div className="border-border overflow-x-auto border-t pt-6">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="pb-6 text-left">
          <span className="font-display text-foreground block text-lg">
            {t("requirements.title")}
          </span>
          <span className="text-muted-foreground mt-1 block text-sm">
            {t("requirements.lead")}
          </span>
        </caption>
        <thead>
          <tr className="border-border text-muted-foreground border-b text-xs">
            <th className="py-3 pr-6 font-medium" scope="col">
              {t("requirements.dependency")}
            </th>
            <th className="py-3 font-medium" scope="col">
              {t("requirements.purpose")}
            </th>
          </tr>
        </thead>
        <tbody>
          {requirements.map((requirement) => (
            <tr
              className="border-border border-b last:border-b-0"
              key={requirement.key}
            >
              <td className="text-foreground py-3 pr-6 align-top">
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  {t(`requirements.items.${requirement.key}.name`)}
                  <span
                    className={
                      requirement.required
                        ? "border-primary text-primary rounded-sm border px-1.5 text-xs whitespace-nowrap"
                        : "border-border text-muted-foreground rounded-sm border px-1.5 text-xs whitespace-nowrap"
                    }
                  >
                    {requirement.required
                      ? t("requirements.required")
                      : t("requirements.optional")}
                  </span>
                </span>
              </td>
              <td className="text-muted-foreground py-3 align-top">
                {t(`requirements.items.${requirement.key}.purpose`)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
