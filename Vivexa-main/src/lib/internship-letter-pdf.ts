import {
  LineCapStyle,
  LineJoinStyle,
  PDFDocument,
  PDFFont,
  PDFPage,
  StandardFonts,
  TextRenderingMode,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setLineCap,
  setLineJoin,
  setLineWidth,
  setStrokingRgbColor,
  setTextRenderingMode,
} from "pdf-lib";
import QRCode from "qrcode";
import {
  A4_HEIGHT_PT,
  A4_WIDTH_PT,
  renderInternshipTemplateVariables,
} from "@/lib/internship-letter-defaults";
import type {
  InternshipLetterTemplate,
  PdfFontFamily,
  PdfFontStyle,
  PdfFontWeight,
  PdfTextStyleConfig,
} from "@/types/internship-certificate";

function parseHexColor(hex?: string) {
  const clean = String(hex || "#0F172A").trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return rgb(0.06, 0.09, 0.16);
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

function resolveStandardFontName(
  family: PdfFontFamily,
  weight: PdfFontWeight,
  style: PdfFontStyle,
): StandardFonts {
  const bold = weight === "bold";
  const italic = style === "italic";

  if (family === "TimesRoman") {
    if (bold && italic) return StandardFonts.TimesRomanBoldItalic;
    if (bold) return StandardFonts.TimesRomanBold;
    if (italic) return StandardFonts.TimesRomanItalic;
    return StandardFonts.TimesRoman;
  }
  if (family === "Courier") {
    if (bold && italic) return StandardFonts.CourierBoldOblique;
    if (bold) return StandardFonts.CourierBold;
    if (italic) return StandardFonts.CourierOblique;
    return StandardFonts.Courier;
  }
  if (bold && italic) return StandardFonts.HelveticaBoldOblique;
  if (bold) return StandardFonts.HelveticaBold;
  if (italic) return StandardFonts.HelveticaOblique;
  return StandardFonts.Helvetica;
}

const BOLD_BODY_VARIABLE_KEYS = new Set<string>([
  "intern_name",
  "designation",
  "department",
  "start_date",
  "end_date",
  "duration",
  "employee_id",
]);

interface StyledTextRun {
  text: string;
  bold: boolean;
}

interface StyledWord {
  runs: StyledTextRun[];
  widthPt: number;
}

interface RichWrappedLine {
  words: StyledWord[];
  wordsWidthPt: number;
  isParagraphEnd: boolean;
}

function resolveRichBodyParagraphs(
  bodyTemplate: string,
  renderedBody: string,
  variables: Record<string, string>,
): StyledTextRun[][] {
  const normalizedRendered = String(renderedBody || "").replace(/\r\n/g, "\n");
  const normalizedTemplate = String(bodyTemplate || "").replace(/\r\n/g, "\n");
  const expectedRendered = renderInternshipTemplateVariables(
    normalizedTemplate,
    variables,
  );

  // Use template placeholders when renderedBody matches template + variables so ONLY actual dynamic fields bold,
  // never accidental literal words matching a value elsewhere in static text.
  const sourceTemplate =
    expectedRendered === normalizedRendered
      ? normalizedTemplate
      : normalizedRendered;

  const paragraphStrings = sourceTemplate.split("\n");
  return paragraphStrings.map((para) => {
    const runs: StyledTextRun[] = [];
    const regex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(para)) !== null) {
      if (match.index > lastIndex) {
        runs.push({
          text: para.slice(lastIndex, match.index),
          bold: false,
        });
      }
      const key = match[1];
      const hasVar = Object.prototype.hasOwnProperty.call(variables, key);
      const value = hasVar ? variables[key] : match[0];
      if (value) {
        runs.push({
          text: value,
          bold: hasVar && BOLD_BODY_VARIABLE_KEYS.has(key),
        });
      }
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < para.length) {
      runs.push({ text: para.slice(lastIndex), bold: false });
    }
    return runs;
  });
}

function measureRunWidth(
  run: StyledTextRun,
  baseFont: PDFFont,
  boldFont: PDFFont,
  fontSize: number,
): number {
  const font = run.bold ? boldFont : baseFont;
  return font.widthOfTextAtSize(run.text, fontSize);
}

function tokenizeParagraphWords(
  runs: StyledTextRun[],
  baseFont: PDFFont,
  boldFont: PDFFont,
  fontSize: number,
): StyledWord[] {
  const words: StyledWord[] = [];
  let currentRuns: StyledTextRun[] = [];

  const flushCurrentWord = () => {
    if (currentRuns.length === 0) return;
    const widthPt = currentRuns.reduce(
      (sum, r) => sum + measureRunWidth(r, baseFont, boldFont, fontSize),
      0,
    );
    words.push({ runs: currentRuns, widthPt });
    currentRuns = [];
  };

  for (const run of runs) {
    const parts = run.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        flushCurrentWord();
      } else {
        const prev = currentRuns[currentRuns.length - 1];
        if (prev && prev.bold === run.bold) {
          prev.text += part;
        } else {
          currentRuns.push({ text: part, bold: run.bold });
        }
      }
    }
  }
  flushCurrentWord();
  return words;
}

function splitLongWordIntoChunks(
  word: StyledWord,
  baseFont: PDFFont,
  boldFont: PDFFont,
  fontSize: number,
  maxWidthPt: number,
): StyledWord[] {
  const chunks: StyledWord[] = [];
  let activeRuns: StyledTextRun[] = [];
  let activeWidth = 0;

  const flushChunk = () => {
    if (activeRuns.length === 0) return;
    chunks.push({ runs: activeRuns, widthPt: activeWidth });
    activeRuns = [];
    activeWidth = 0;
  };

  for (const run of word.runs) {
    const font = run.bold ? boldFont : baseFont;
    for (const ch of run.text) {
      const chWidth = font.widthOfTextAtSize(ch, fontSize);
      if (activeRuns.length > 0 && activeWidth + chWidth > maxWidthPt) {
        flushChunk();
      }
      const prev = activeRuns[activeRuns.length - 1];
      if (prev && prev.bold === run.bold) {
        prev.text += ch;
      } else {
        activeRuns.push({ text: ch, bold: run.bold });
      }
      activeWidth += chWidth;
    }
  }
  flushChunk();
  return chunks;
}

function wrapRichParagraphsIntoLines(
  paragraphs: StyledTextRun[][],
  baseFont: PDFFont,
  boldFont: PDFFont,
  fontSize: number,
  maxWidthPt: number,
): RichWrappedLine[] {
  const safeMaxWidth = Math.max(40, maxWidthPt);
  const spaceWidthPt = baseFont.widthOfTextAtSize(" ", fontSize);
  const lines: RichWrappedLine[] = [];

  for (const paraRuns of paragraphs) {
    const words = tokenizeParagraphWords(
      paraRuns,
      baseFont,
      boldFont,
      fontSize,
    );
    if (words.length === 0) {
      lines.push({ words: [], wordsWidthPt: 0, isParagraphEnd: true });
      continue;
    }

    let currentWords: StyledWord[] = [];
    let currentWordsWidthPt = 0;

    for (const word of words) {
      const currentLineWidth =
        currentWordsWidthPt +
        (currentWords.length > 0 ? currentWords.length * spaceWidthPt : 0);
      if (currentLineWidth + word.widthPt <= safeMaxWidth) {
        currentWords.push(word);
        currentWordsWidthPt += word.widthPt;
      } else {
        if (currentWords.length > 0) {
          lines.push({
            words: currentWords,
            wordsWidthPt: currentWordsWidthPt,
            isParagraphEnd: false,
          });
          currentWords = [];
          currentWordsWidthPt = 0;
        }
        if (word.widthPt > safeMaxWidth) {
          const splitWords = splitLongWordIntoChunks(
            word,
            baseFont,
            boldFont,
            fontSize,
            safeMaxWidth,
          );
          for (let i = 0; i < splitWords.length; i++) {
            const piece = splitWords[i];
            if (i < splitWords.length - 1) {
              lines.push({
                words: [piece],
                wordsWidthPt: piece.widthPt,
                isParagraphEnd: false,
              });
            } else {
              currentWords = [piece];
              currentWordsWidthPt = piece.widthPt;
            }
          }
        } else {
          currentWords = [word];
          currentWordsWidthPt = word.widthPt;
        }
      }
    }

    if (currentWords.length > 0) {
      lines.push({
        words: currentWords,
        wordsWidthPt: currentWordsWidthPt,
        isParagraphEnd: true,
      });
    }
  }

  return lines;
}

function drawStyledRichTextBox(
  page: PDFPage,
  paragraphs: StyledTextRun[][],
  config: PdfTextStyleConfig,
  baseFont: PDFFont,
  boldFont: PDFFont,
  scaleX: number,
  scaleY: number,
  pageHeightPt: number,
) {
  const xPt = config.x * scaleX;
  const topPt = config.y * scaleY;
  const boxWidthPt = Math.max(40, config.width * scaleX);
  const boxHeightPt = config.height ? config.height * scaleY : undefined;
  const fontSize = Math.max(6, Number(config.fontSize) || 11);
  const lineHeightPt = fontSize * (Number(config.lineSpacing) || 1.45);
  const color = parseHexColor(config.color);
  const spaceWidthPt = baseFont.widthOfTextAtSize(" ", fontSize);

  const syntheticStrokeRatio =
    config.fontWeight === "medium"
      ? 0.022
      : config.fontWeight === "semibold"
        ? 0.036
        : 0;

  const drawRun = (
    run: StyledTextRun,
    drawX: number,
    drawY: number,
  ): number => {
    const runFont = run.bold ? boldFont : baseFont;
    // Dynamic bold values use the crisp StandardFonts Bold face without stacking faux stroke.
    const applySyntheticStroke = syntheticStrokeRatio > 0 && !run.bold;
    if (applySyntheticStroke) {
      page.pushOperators(
        pushGraphicsState(),
        setTextRenderingMode(TextRenderingMode.FillAndOutline),
        setLineWidth(Number((fontSize * syntheticStrokeRatio).toFixed(3))),
        setLineJoin(LineJoinStyle.Round),
        setLineCap(LineCapStyle.Round),
        setStrokingRgbColor(color.red, color.green, color.blue),
      );
    }
    try {
      page.drawText(run.text, {
        x: drawX,
        y: drawY,
        size: fontSize,
        font: runFont,
        color,
      });
    } finally {
      if (applySyntheticStroke) {
        page.pushOperators(popGraphicsState());
      }
    }
    return runFont.widthOfTextAtSize(run.text, fontSize);
  };

  const lines = wrapRichParagraphsIntoLines(
    paragraphs,
    baseFont,
    boldFont,
    fontSize,
    boxWidthPt,
  );
  let cursorY = pageHeightPt - topPt - fontSize;

  for (const line of lines) {
    if (
      boxHeightPt &&
      topPt + fontSize + (pageHeightPt - topPt - fontSize - cursorY) >
        topPt + boxHeightPt
    ) {
      break;
    }

    if (line.words.length > 0) {
      const isJustified =
        config.textAlign === "justify" &&
        !line.isParagraphEnd &&
        line.words.length > 1;

      if (!isJustified) {
        // Coalesce contiguous same-weight runs on non-justified lines for clean PDF text extraction & exact kerning.
        const coalescedRuns: StyledTextRun[] = [];
        for (let i = 0; i < line.words.length; i++) {
          const wordRuns = line.words[i].runs;
          for (const r of wordRuns) {
            const prev = coalescedRuns[coalescedRuns.length - 1];
            if (prev && prev.bold === r.bold) {
              prev.text += r.text;
            } else {
              coalescedRuns.push({ text: r.text, bold: r.bold });
            }
          }
          if (i < line.words.length - 1) {
            const nextWordFirstRun = line.words[i + 1]?.runs[0];
            const prev = coalescedRuns[coalescedRuns.length - 1];
            const spaceBold =
              Boolean(prev?.bold) && Boolean(nextWordFirstRun?.bold);
            if (prev && prev.bold === spaceBold) {
              prev.text += " ";
            } else {
              coalescedRuns.push({ text: " ", bold: spaceBold });
            }
          }
        }

        const totalLineWidthPt = coalescedRuns.reduce(
          (sum, r) => sum + measureRunWidth(r, baseFont, boldFont, fontSize),
          0,
        );
        let cursorX = xPt;
        if (config.textAlign === "center") {
          cursorX = xPt + (boxWidthPt - totalLineWidthPt) / 2;
        } else if (config.textAlign === "right") {
          cursorX = xPt + boxWidthPt - totalLineWidthPt;
        }

        for (const run of coalescedRuns) {
          cursorX += drawRun(run, cursorX, cursorY);
        }
      } else {
        const gapPt = Math.max(
          spaceWidthPt,
          (boxWidthPt - line.wordsWidthPt) / (line.words.length - 1),
        );
        let cursorX = xPt;
        for (let i = 0; i < line.words.length; i++) {
          const word = line.words[i];
          for (const run of word.runs) {
            cursorX += drawRun(run, cursorX, cursorY);
          }
          if (i < line.words.length - 1) {
            cursorX += gapPt;
          }
        }
      }
    }

    cursorY -= lineHeightPt;
  }
}

function drawStyledTextBox(
  page: PDFPage,
  text: string,
  config: PdfTextStyleConfig,
  font: PDFFont,
  scaleX: number,
  scaleY: number,
  pageHeightPt: number,
) {
  const paragraphs: StyledTextRun[][] = String(text || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => (line ? [{ text: line, bold: false }] : []));

  drawStyledRichTextBox(
    page,
    paragraphs,
    config,
    font,
    font,
    scaleX,
    scaleY,
    pageHeightPt,
  );
}

export interface RenderInternshipPdfParams {
  template: InternshipLetterTemplate;
  renderedTitle: string;
  renderedBody: string;
  variables: Record<string, string>;
  verificationUrl: string;
  letterheadPdfBytes?: Uint8Array | null;
  signatureImageBytes?: Uint8Array | null;
}

export async function generateInternshipLetterPdfBytes(
  params: RenderInternshipPdfParams,
): Promise<{
  pdfBytes: Uint8Array;
  usedLetterhead: boolean;
}> {
  const {
    template,
    renderedTitle,
    renderedBody,
    variables,
    verificationUrl,
    letterheadPdfBytes,
    signatureImageBytes,
  } = params;

  let pdfDoc: PDFDocument;
  let usedLetterhead = false;

  if (letterheadPdfBytes && letterheadPdfBytes.byteLength > 0) {
    const sourceDoc = await PDFDocument.load(letterheadPdfBytes);
    pdfDoc = await PDFDocument.create();
    const [copiedPage] = await pdfDoc.copyPages(sourceDoc, [0]);
    pdfDoc.addPage(copiedPage);
    usedLetterhead = true;
  } else {
    pdfDoc = await PDFDocument.create();
    pdfDoc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);
  }

  const page = pdfDoc.getPage(0);
  const { width: pageWidthPt, height: pageHeightPt } = page.getSize();
  const scaleX = pageWidthPt / (template.pageWidthMm || 210);
  const scaleY = pageHeightPt / (template.pageHeightMm || 297);

  const fontCache = new Map<StandardFonts, PDFFont>();
  const getFont = async (cfg: PdfTextStyleConfig) => {
    const name = resolveStandardFontName(
      cfg.fontFamily,
      cfg.fontWeight,
      cfg.fontStyle,
    );
    const cached = fontCache.get(name);
    if (cached) return cached;
    const embedded = await pdfDoc.embedFont(name);
    fontCache.set(name, embedded);
    return embedded;
  };

  if (!usedLetterhead) {
    // Subtle neutral guide border only if official blank letterhead file has not been uploaded yet
    page.drawRectangle({
      x: 18,
      y: 18,
      width: pageWidthPt - 36,
      height: pageHeightPt - 36,
      borderWidth: 0.75,
      borderColor: rgb(0.85, 0.88, 0.92),
    });
  }

  // 1. Title
  if (renderedTitle.trim()) {
    const titleFont = await getFont(template.titleStyle);
    drawStyledTextBox(
      page,
      renderedTitle,
      template.titleStyle,
      titleFont,
      scaleX,
      scaleY,
      pageHeightPt,
    );
  }

  // 2. Main letter content (dynamic key fields automatically highlighted in Bold)
  const bodyFont = await getFont(template.mainContent);
  const bodyBoldFont = await getFont({
    ...template.mainContent,
    fontWeight: "bold",
  });
  const bodyParagraphs = resolveRichBodyParagraphs(
    template.bodyTemplate,
    renderedBody,
    variables,
  );
  drawStyledRichTextBox(
    page,
    bodyParagraphs,
    template.mainContent,
    bodyFont,
    bodyBoldFont,
    scaleX,
    scaleY,
    pageHeightPt,
  );

  // 3. Issue Date & Certificate ID
  const issueDateFont = await getFont(template.issueDate);
  const renderedIssueDate = renderInternshipTemplateVariables(
    template.issueDate.template,
    variables,
  );
  drawStyledTextBox(
    page,
    renderedIssueDate,
    template.issueDate,
    issueDateFont,
    scaleX,
    scaleY,
    pageHeightPt,
  );

  const certIdFont = await getFont(template.certificateIdField);
  const renderedCertId = renderInternshipTemplateVariables(
    template.certificateIdField.template,
    variables,
  );
  drawStyledTextBox(
    page,
    renderedCertId,
    template.certificateIdField,
    certIdFont,
    scaleX,
    scaleY,
    pageHeightPt,
  );

  // 4. Signature Area
  const sig = template.signatureArea;
  const resolveSignatureElementXMm = (elementWidthMm: number): number => {
    if (sig.textAlign === "center") {
      return sig.x + Math.max(0, sig.width - elementWidthMm) / 2;
    }
    if (sig.textAlign === "right") {
      return sig.x + Math.max(0, sig.width - elementWidthMm);
    }
    return sig.x;
  };

  if (sig.showLine !== false) {
    const lineY = pageHeightPt - (sig.y + 4) * scaleY;
    const ruleWidthMm = Math.min(sig.width, 55);
    const ruleStartMm = resolveSignatureElementXMm(ruleWidthMm);
    page.drawLine({
      start: { x: ruleStartMm * scaleX, y: lineY },
      end: { x: (ruleStartMm + ruleWidthMm) * scaleX, y: lineY },
      thickness: 0.8,
      color: parseHexColor(sig.color),
    });
  }

  if (signatureImageBytes && signatureImageBytes.byteLength > 0) {
    try {
      const sigImg = await pdfDoc.embedPng(signatureImageBytes).catch(() =>
        pdfDoc.embedJpg(signatureImageBytes),
      );
      const imgWidthMm = Math.min(sig.width, 40);
      page.drawImage(sigImg, {
        x: resolveSignatureElementXMm(imgWidthMm) * scaleX,
        y: pageHeightPt - (sig.y + 3) * scaleY,
        width: imgWidthMm * scaleX,
        height: 12 * scaleY,
      });
    } catch {
      // Skip malformed optional signature image gracefully
    }
  }

  const sigFont = await getFont(sig);
  drawStyledTextBox(
    page,
    sig.label,
    { ...sig, y: sig.y + 6 },
    sigFont,
    scaleX,
    scaleY,
    pageHeightPt,
  );

  // 5. Verification QR Code
  const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
    width: 360,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0F172A", light: "#FFFFFF" },
  });
  const base64Data = qrDataUrl.split(",")[1];
  const qrPngBytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
  const qrImage = await pdfDoc.embedPng(qrPngBytes);

  const qrSizePt = template.qrCode.size * Math.min(scaleX, scaleY);
  page.drawImage(qrImage, {
    x: template.qrCode.x * scaleX,
    y: pageHeightPt - template.qrCode.y * scaleY - qrSizePt,
    width: qrSizePt,
    height: qrSizePt,
  });

  const pdfBytes = await pdfDoc.save();
  return { pdfBytes, usedLetterhead };
}
