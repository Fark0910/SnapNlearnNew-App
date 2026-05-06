export type ScanResponse = {
  content: string;
  sections: { title: string; details: string }[];
  confidence: string;
};

type RawSubSection = {
  title?: string;
  content?: string;
};

type RawSection = {
  title?: string;
  content?: string;
  details?: string;
  sub_sections?: RawSubSection[];
};

type RawScanResponse = {
  content?: string;
  sections?: RawSection[];
  confidence?: string;
};

const stripMarkdown = (text: string | undefined | null): string =>
  (text ?? '').replace(/\*\*/g, '').trim();

export const normalizeScanResponse = (raw: any): ScanResponse => {
  const data = (raw || {}) as RawScanResponse;

  const content = stripMarkdown(data.content);
  const confidence = data.confidence ?? '';

  const sections: { title: string; details: string }[] = [];

  (data.sections ?? []).forEach((sec) => {
    const baseTitle = stripMarkdown(sec.title);

    const mainDetails = stripMarkdown(sec.details ?? sec.content);
    if (baseTitle && mainDetails) {
      sections.push({ title: baseTitle, details: mainDetails });
    }

    (sec.sub_sections ?? []).forEach((sub) => {
      const subTitle = stripMarkdown(sub.title);
      const subDetails = stripMarkdown(sub.content);
      if (subDetails) {
        sections.push({
          title: subTitle || baseTitle,
          details: subDetails,
        });
      }
    });
  });

  return {
    content,
    sections,
    confidence,
  };
};

