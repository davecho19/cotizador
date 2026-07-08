import { useState, useEffect } from "react";
import { jsPDF } from "jspdf";
import {
  FileText,
  User,
  Calendar,
  Hash,
  Plus,
  Trash2,
  FileDown,
  Sparkles,
  Phone,
  Mail,
  Building,
  CheckCircle2,
  Award,
  BookOpen,
  Check,
  ChevronRight,
  Info
} from "lucide-react";
import {
  PLANES_DATA,
  MODULOS_POR_TIER,
  DETALLE_SUBMODULOS,
  NICHOS_DATA,
  ASESORES_DATA,
  ADICIONALES_ESTANDAR,
  ADICIONALES_CONTADOR,
  COMPROBANTES_ADICIONALES_CONTADOR,
  Plan
} from "./data";

export default function App() {
  // Client Data States
  const [ruc, setRuc] = useState("");
  const [nombre, setNombre] = useState("");
  const [nicho, setNicho] = useState("");
  const [fecha, setFecha] = useState(new Date().toISOString().split("T")[0]);
  const [numeroPropuesta, setNumeroPropuesta] = useState("0001");

  // Advisor States
  const [asesorSelect, setAsesorSelect] = useState("");
  const [asesorOtroNombre, setAsesorOtroNombre] = useState("");
  const [asesorOtroTelefono, setAsesorOtroTelefono] = useState("");

  // Plan Selection States
  const [tipoPlan, setTipoPlan] = useState<"facturacion" | "erp" | "contador">("facturacion");
  const [planIndex, setPlanIndex] = useState(0);

  // Adicionales States
  const [adicionalSelect, setAdicionalSelect] = useState("");
  const [adicionalCantidad, setAdicionalCantidad] = useState(1);
  const [adicionalesAgregados, setAdicionalesAgregados] = useState<{ nombre: string; cantidad: number; precio: number }[]>([]);

  // Discount States
  const [descuentoPlanPct, setDescuentoPlanPct] = useState(0);
  const [descuentoAdicionalesPct, setDescuentoAdicionalesPct] = useState(0);

  // Message or UI States
  const [pdfSuccess, setPdfSuccess] = useState(false);

  // Sync index when changing plan category
  useEffect(() => {
    setPlanIndex(0);
    // Auto-populate first adicional option
    const options = getAdicionalOptions();
    if (options.length > 0) {
      setAdicionalSelect(options[0].valor);
    }
  }, [tipoPlan]);

  // Helper to get applicable adicionales based on category
  const getAdicionalOptions = () => {
    if (tipoPlan === "contador") {
      return [...ADICIONALES_ESTANDAR, ...ADICIONALES_CONTADOR];
    }
    return ADICIONALES_ESTANDAR;
  };

  // Get current selected plan
  const plan: Plan = PLANES_DATA[tipoPlan][planIndex] || PLANES_DATA[tipoPlan][0];

  // Extraction helper for Comprobantes and Usuarios
  const extraerComprobantesUsuarios = (modulos: string[]) => {
    const comprobantes = modulos.find(m => /comprobante/i.test(m)) || "";
    const usuarios = modulos.find(m => /usuario/i.test(m)) || "";
    return { comprobantes, usuarios };
  };

  // Handler to add custom adicionales
  const handleAgregarAdicional = () => {
    if (!adicionalSelect) return;
    const options = getAdicionalOptions();
    const selectedOpt = options.find(o => o.valor === adicionalSelect);
    if (!selectedOpt) return;

    const existIndex = adicionalesAgregados.findIndex(a => a.nombre === selectedOpt.valor);
    if (existIndex > -1) {
      const updated = [...adicionalesAgregados];
      updated[existIndex].cantidad += adicionalCantidad;
      setAdicionalesAgregados(updated);
    } else {
      setAdicionalesAgregados([
        ...adicionalesAgregados,
        { nombre: selectedOpt.valor, cantidad: adicionalCantidad, precio: selectedOpt.precio }
      ]);
    }
    setAdicionalCantidad(1);
  };

  // Remove adicional
  const handleEliminarAdicional = (index: number) => {
    const updated = [...adicionalesAgregados];
    updated.splice(index, 1);
    setAdicionalesAgregados(updated);
  };

  // Financial Calculations
  const precioPlan = plan ? plan.precio : 0;
  const totalAdicionales = adicionalesAgregados.reduce((acc, a) => acc + (a.precio * a.cantidad), 0);

  const valorDescPlan = precioPlan * (descuentoPlanPct / 100);
  const valorDescAdic = totalAdicionales * (descuentoAdicionalesPct / 100);

  const subtotal = (precioPlan - valorDescPlan) + (totalAdicionales - valorDescAdic);
  const iva = subtotal * 0.15; // 15% VAT for Ecuador
  const totalAnual = subtotal + iva;

  // Partner status validation
  const esSocioEstrategico = tipoPlan === "contador" && plan.valor === "ilimitadas";

  // Get current advisor info
  const getAsesorInfo = () => {
    if (asesorSelect === "otro") {
      return {
        nombre: asesorOtroNombre || "ASESOR INDEPENDIENTE",
        correo: "",
        telefono: asesorOtroTelefono || ""
      };
    }
    return ASESORES_DATA[asesorSelect] || { nombre: "", correo: "", telefono: "" };
  };

  // Capitalize name / title helper
  const tituloModulo = (clave: string) => {
    return clave.split(" ").map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");
  };

  // PDF Generation Function
  const handleGenerarPDF = () => {
    const infoAsesor = getAsesorInfo();
    if (!nombre.trim()) {
      alert("Por favor ingrese el Nombre o Empresa del cliente.");
      return;
    }
    if (!infoAsesor.nombre) {
      alert("Por favor seleccione un asesor o ingrese los datos del mismo.");
      return;
    }

    const pdf = new jsPDF("p", "mm", "a4");
    const PAGE_W = 210;
    const PAGE_H = 297;
    const MX = 14;

    // Color definitions
    const C_DARK_BLUE: [number, number, number] = [11, 60, 93]; // Brand Dark Blue
    const C_LIGHT_BLUE_BG: [number, number, number] = [240, 246, 250]; // Table alternate backgrounds
    const C_ORANGE: [number, number, number] = [255, 112, 0]; // Brand Orange
    const C_DARK_ORANGE: [number, number, number] = [204, 85, 0]; // Darker Orange for subtitles
    const C_WHITE: [number, number, number] = [255, 255, 255];
    const C_DIM_TEXT: [number, number, number] = [70, 80, 90]; // Off-black / deep slate body text
    const C_BORDER_BLUE: [number, number, number] = [180, 198, 211]; // Slate border

    // Helper: Background and border frame
    const drawPageStructure = () => {
      // 1. Clean White page (no dark blue full background)
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, PAGE_W, PAGE_H, "F");

      // 2. Elegant subtle border around the margins
      pdf.setDrawColor(...C_BORDER_BLUE);
      pdf.setLineWidth(0.4);
      pdf.roundedRect(6, 6, PAGE_W - 12, PAGE_H - 12, 4, 4, "S");

      // 3. Custom orange double-thick corner highlights for a premium editorial look
      pdf.setDrawColor(...C_ORANGE);
      pdf.setLineWidth(1.4);
      const s = 11;
      // Top-right corner
      pdf.line(PAGE_W - 10 - s, 10, PAGE_W - 10, 10);
      pdf.line(PAGE_W - 10, 10, PAGE_W - 10, 10 + s);
      // Bottom-left corner
      pdf.line(10, PAGE_H - 10, 10 + s, PAGE_H - 10);
      pdf.line(10, PAGE_H - 10 - s, 10, PAGE_H - 10);
    };

    // Helper: Draw cell for investment summaries
    const drawSummaryRow = (label: string, value: string, x: number, y: number, w: number, isBold: boolean, isBig: boolean) => {
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(isBig ? 12 : (isBold ? 10.5 : 9));
      const valW = pdf.getTextWidth(value);
      const maxLabelW = w - valW - 4;

      pdf.setFont("helvetica", isBold ? "bold" : "normal");
      pdf.setFontSize(isBold ? 10 : 9);
      pdf.setTextColor(isBold ? C_ORANGE[0] : C_DIM_TEXT[0], isBold ? C_ORANGE[1] : C_DIM_TEXT[1], isBold ? C_ORANGE[2] : C_DIM_TEXT[2]);

      // Handle long labels elegantly
      let labelText = label;
      if (pdf.getTextWidth(labelText) > maxLabelW) {
        labelText = labelText.substring(0, 24) + "...";
      }
      pdf.text(labelText, x, y);

      // Value aligned right
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(isBig ? 12 : (isBold ? 10.5 : 9));
      pdf.setTextColor(isBold ? C_ORANGE[0] : C_DARK_BLUE[0], isBold ? C_ORANGE[1] : C_DARK_BLUE[1], isBold ? C_ORANGE[2] : C_DARK_BLUE[2]);
      pdf.text(value, x + w, y, { align: "right" });
    };

    // Special Date formatter: e.g. "7-julio-2028"
    const formatearFechaEspecial = (fechaInput: string) => {
      const meses = [
        "enero", "febrero", "marzo", "abril", "mayo", "junio",
        "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
      ];
      let d = new Date();
      if (fechaInput) {
        const parts = fechaInput.split("-");
        if (parts.length === 3) {
          d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        }
      }
      const dia = d.getDate();
      const mes = meses[d.getMonth()];
      const anio = d.getFullYear();
      return `${dia}-${mes}-${anio}`;
    };

    const fechaEspecial = formatearFechaEspecial(fecha);
    const proformaTexto = `UpConta-${numeroPropuesta || "0001"}-${fechaEspecial}`;

    // PDF Title Logic
    let tituloPropuesta = "PROPUESTA COMERCIAL";
    if (tipoPlan === "contador" && plan.valor === "tax_ilimitado") tituloPropuesta = "PLAN CONTADOR TAX";
    if (tipoPlan === "contador" && plan.valor === "ilimitadas") tituloPropuesta = "ALIADO ESTRATÉGICO";

    // ================= PAGE 1 =================
    drawPageStructure();

    // 1. Upper Header Area
    // Left: Logo UpConta (Up is Orange, Conta is Dark Blue) - enlarged and bold
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(36);
    pdf.setTextColor(...C_ORANGE);
    pdf.text("Up", MX, 26);
    pdf.setTextColor(...C_DARK_BLUE);
    pdf.text("Conta", MX + pdf.getTextWidth("Up") + 0.5, 26);

    // Right: Propuesta Commercial Title
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(19);
    pdf.setTextColor(...C_DARK_BLUE);
    pdf.text(tituloPropuesta, PAGE_W - MX, 26, { align: "right" });

    // Divider
    pdf.setDrawColor(...C_DARK_BLUE);
    pdf.setLineWidth(0.8);
    pdf.line(MX, 32, PAGE_W - MX, 32);

    // 2. Client Name and RUC Section - Centered in format: david santander - Ruc 1232141241
    const clienteTextoCentrado = ruc 
      ? `${nombre.trim()} - Ruc ${ruc.trim()}` 
      : nombre.trim();

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13); // A slightly smaller font size so that the entire centered string fits beautifully on one line
    pdf.setTextColor(...C_DARK_BLUE);
    pdf.text(clienteTextoCentrado, PAGE_W / 2, 44, { align: "center" });

    // Secondary subtle divider
    pdf.setDrawColor(...C_BORDER_BLUE);
    pdf.setLineWidth(0.4);
    pdf.line(MX, 48, PAGE_W - MX, 48);

    // 3. Vertical Metadata stack on the Left (Requirement: N° Proforma, plan, comprobantes, usuarios, empresas)
    let dy = 60;
    const col1X = MX;

    const drawMetaItem = (lbl: string, val: string, x: number, y: number) => {
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11.5); // Enlarged font size
      pdf.setTextColor(...C_DARK_BLUE);
      pdf.text(lbl, x, y);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11.5); // Enlarged font size
      pdf.setTextColor(...C_DIM_TEXT);
      pdf.text(val, x + pdf.getTextWidth(lbl) + 1.5, y);
    };

    const anioSeleccionado = fecha ? fecha.split("-")[0] : "2026";
    const proformaTextoArriba = `UpConta-${numeroPropuesta || "0001"}-${anioSeleccionado}`;
    drawMetaItem("N° Proforma: ", proformaTextoArriba, col1X, dy);
    dy += 7.5;

    drawMetaItem("Plan: ", plan.nombre, col1X, dy);
    dy += 7.5;

    if (plan.modulos) {
      const { comprobantes, usuarios } = extraerComprobantesUsuarios(plan.modulos);
      if (comprobantes) {
        drawMetaItem("Comprobantes: ", comprobantes, col1X, dy);
        dy += 7.5;
      }
      if (usuarios) {
        drawMetaItem("Usuarios: ", usuarios, col1X, dy);
        dy += 7.5;
      }
    }

    // Empresas (Enterprise metadata count based on plan tier)
    let empresasVal = "1 Empresa RUC";
    if (tipoPlan === "contador") {
      if (plan.valor === "ilimitadas") {
        empresasVal = "Empresas Ilimitadas";
      } else if (plan.valor === "tax_ilimitado") {
        empresasVal = "Empresas Ilimitadas (Solo Impuestos)";
      } else {
        empresasVal = `${plan.valor || "1"} Empresa(s)`;
      }
    } else if (plan.tier === "erp_premium") {
      empresasVal = "3 Empresas RUC";
    }
    drawMetaItem("Empresas: ", empresasVal, col1X, dy);
    dy += 7.5;

    // 4. Unified Table with Navy Blue headers, detailing both the plan and any additions (Name, Quantity, Price, Total)
    let ty = dy + 6;
    const tx = MX;
    const tw = 104;
    const rowH = 7.5;

    // Table Title (Dark Blue)
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.setTextColor(...C_DARK_BLUE);
    pdf.text("DETALLE DE LA PROPUESTA", tx, ty);
    ty += 5;

    // Header (Navy Blue background, white text)
    const colsP = [
      { w: 46, t: "DESCRIPCIÓN" }, 
      { w: 18, t: "CANTIDAD" }, 
      { w: 20, t: "PRECIO" }, 
      { w: 20, t: "TOTAL" }
    ];
    let cx = tx;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    colsP.forEach(col => {
      pdf.setFillColor(...C_DARK_BLUE);
      pdf.setDrawColor(...C_DARK_BLUE);
      pdf.rect(cx, ty, col.w, rowH, "FD");
      pdf.setTextColor(...C_WHITE);
      pdf.text(col.t, cx + col.w / 2, ty + rowH / 2 + 1.2, { align: "center" });
      cx += col.w;
    });
    ty += rowH;

    // Row 1: Plan selected details
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(...C_DARK_BLUE);
    
    let rx = tx;
    const planCells = [
      { w: 46, t: `PLAN ${plan.nombre.toUpperCase()}`, align: "left" },
      { w: 18, t: "1", align: "center" },
      { w: 20, t: `$${precioPlan.toFixed(2)}`, align: "center" },
      { w: 20, t: `$${precioPlan.toFixed(2)}`, align: "right" }
    ];
    
    planCells.forEach(cell => {
      pdf.setFillColor(...C_LIGHT_BLUE_BG);
      pdf.setDrawColor(...C_DARK_BLUE);
      pdf.setLineWidth(0.25);
      pdf.rect(rx, ty, cell.w, rowH, "FD");

      const textX = cell.align === "right" ? rx + cell.w - 3 : cell.align === "center" ? rx + cell.w / 2 : rx + 3;
      pdf.setFont("helvetica", cell.align === "left" ? "bold" : "normal");
      pdf.setTextColor(...C_DARK_BLUE);
      pdf.text(cell.t, textX, ty + rowH / 2 + 1.2, { align: cell.align as "left" | "center" | "right" });
      rx += cell.w;
    });
    ty += rowH;

    // Rows 2+: Adicionales if any
    if (adicionalesAgregados.length > 0) {
      adicionalesAgregados.forEach((item, index) => {
        let etiqueta = tituloModulo(item.nombre).toUpperCase();
        if (COMPROBANTES_ADICIONALES_CONTADOR[item.nombre]) {
          etiqueta = `${item.nombre.toUpperCase()} (${COMPROBANTES_ADICIONALES_CONTADOR[item.nombre].toUpperCase()})`;
        }

        const adicCells = [
          { w: 46, t: etiqueta, align: "left" },
          { w: 18, t: String(item.cantidad), align: "center" },
          { w: 20, t: `$${item.precio.toFixed(2)}`, align: "center" },
          { w: 20, t: `$${(item.precio * item.cantidad).toFixed(2)}`, align: "right" }
        ];

        let rxA = tx;
        adicCells.forEach(cell => {
          const rowBgColor: [number, number, number] = index % 2 === 1 ? C_LIGHT_BLUE_BG : [255, 255, 255];
          pdf.setFillColor(...rowBgColor);
          pdf.setDrawColor(...C_DARK_BLUE);
          pdf.setLineWidth(0.25);
          pdf.rect(rxA, ty, cell.w, rowH, "FD");

          const textX = cell.align === "right" ? rxA + cell.w - 3 : cell.align === "center" ? rxA + cell.w / 2 : rxA + 3;
          pdf.setFont("helvetica", cell.align === "left" ? "bold" : "normal");
          pdf.setTextColor(...C_DARK_BLUE);
          pdf.text(cell.t, textX, ty + rowH / 2 + 1.2, { align: cell.align as "left" | "center" | "right" });
          rxA += cell.w;
        });
        ty += rowH;
      });
    }

    const finColumnasIzquierda = ty + 8;

    // 5. Right column investment summary box (Sits side-by-side)
    const bx = tx + tw + 8;
    const bw = PAGE_W - MX - bx;
    const by = 56; 

    // Title
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10.5);
    pdf.setTextColor(...C_DARK_BLUE);
    pdf.text("INVERSIÓN ANUAL", bx + bw / 2, by + 8, { align: "center" });

    // Divider inside box
    pdf.setDrawColor(...C_BORDER_BLUE);
    pdf.setLineWidth(0.3);
    pdf.line(bx + 4, by + 12, bx + bw - 4, by + 12);

    let ry = by + 20;
    const lineGap = 8.5;
    const valW = bw - 10;
    const labelX = bx + 5;

    drawSummaryRow("PLAN BASE", `$${precioPlan.toFixed(2)}`, labelX, ry, valW, false, false); ry += lineGap;
    drawSummaryRow(`DSCTO. PLAN (${descuentoPlanPct}%)`, `-$${valorDescPlan.toFixed(2)}`, labelX, ry, valW, false, false); ry += lineGap;
    drawSummaryRow("ADICIONALES", `$${totalAdicionales.toFixed(2)}`, labelX, ry, valW, false, false); ry += lineGap;
    
    // Only draw DSCTO. ADIC. if there is a discount (> 0%)
    if (descuentoAdicionalesPct > 0 || valorDescAdic > 0) {
      drawSummaryRow(`DSCTO. ADIC. (${descuentoAdicionalesPct}%)`, `-$${valorDescAdic.toFixed(2)}`, labelX, ry, valW, false, false); 
      ry += lineGap;
    }

    // Subtotal Row with dynamic light blue-gray background
    pdf.setFillColor(...C_LIGHT_BLUE_BG);
    pdf.rect(bx + 0.4, ry - 6, bw - 0.8, lineGap, "F");
    drawSummaryRow("SUBTOTAL NETO", `$${subtotal.toFixed(2)}`, labelX, ry + 0.5, valW, true, false); ry += lineGap + 1;

    drawSummaryRow("IVA (15%)", `$${iva.toFixed(2)}`, labelX, ry, valW, false, false); ry += lineGap;

    // Total Row with solid Navy Blue background and white text
    pdf.setFillColor(...C_DARK_BLUE);
    pdf.rect(bx + 0.4, ry - 6, bw - 0.8, lineGap + 3, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.setTextColor(...C_WHITE);
    pdf.text("TOTAL ANUAL", labelX, ry + 2);
    pdf.text(`$${totalAnual.toFixed(2)}`, bx + bw - 5, ry + 2, { align: "right" });

    // Draw the box boundary with dynamic height (ending exactly at the bottom of the Total Annual solid bar)
    const finalBoxH = (ry + 5.5) - by;
    pdf.setDrawColor(...C_DARK_BLUE);
    pdf.setLineWidth(0.4);
    pdf.roundedRect(bx, by, bw, finalBoxH, 2, 2, "S");

    // 6. Section "Sobre UpConta" and "Propuesta de Valor" (with line spacing!)
    const finalTableBottom = Math.max(finColumnasIzquierda, by + finalBoxH);
    let ey = finalTableBottom + 12;

    // Spacing Helper for Paragraphs (with full justification and line spacing)
    const drawSpacedSection = (title: string, text: string, yPos: number) => {
      // Title (Dark Blue)
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12.5);
      pdf.setTextColor(...C_DARK_BLUE);
      pdf.text(title.toUpperCase(), MX + 8, yPos);

      // Separator (Subtitles are Dark Orange)
      pdf.setDrawColor(...C_DARK_ORANGE);
      pdf.setLineWidth(0.4);
      pdf.line(MX + 8, yPos + 2, PAGE_W - MX - 8, yPos + 2);

      // Paragraph with high vertical line spacing and full justification
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11); // Enlarged body font
      pdf.setTextColor(...C_DIM_TEXT);

      const anchoTexto = PAGE_W - 2 * MX - 16;
      pdf.text(text, MX + 8, yPos + 9, {
        align: "justify",
        maxWidth: anchoTexto,
        lineHeightFactor: 1.5
      });

      // Compute total height precisely for the next section Y placement
      const lines = pdf.splitTextToSize(text, anchoTexto);
      const fontHeightInMm = (11 * 0.352778); // 11pt to mm
      const lineGapInMm = fontHeightInMm * 1.5;
      const totalHeight = lines.length * lineGapInMm;

      return yPos + 9 + totalHeight + 4;
    };

    // Render Sobre UpConta
    const textoSobre = "UpConta, con más de 7 años de experiencia y el respaldo de 10,000 clientes en Ecuador y México, ha evolucionado de un sistema contable a un ERP robusto, modular y 100% online que orquesta los procesos de negocio de forma integral. Más que un software, ofrecemos un ecosistema intuitivo y seguro, con automatización, implementación inmediata y soporte experto para potenciar el crecimiento empresarial.";
    let nextY = drawSpacedSection("SOBRE UPCONTA", textoSobre, ey);

    // Render Nicho Propuesta de Valor (if applicable)
    const nichoSelected = NICHOS_DATA[nicho];
    if (nichoSelected) {
      nextY = drawSpacedSection(`PROPUESTA DE VALOR — ${nichoSelected.titulo}`, nichoSelected.valor, nextY + 6);
    }

    // 7. Footer - Signature of the Adviser (Static position at the bottom of Page 1)
    const footerY = PAGE_H - 26;

    // Subtle dark blue divider line for the footer
    pdf.setDrawColor(...C_DARK_BLUE);
    pdf.setLineWidth(0.8);
    pdf.line(PAGE_W / 2, footerY - 7, PAGE_W / 2, footerY + 8);

    // Left Column: Adviser Name and Title
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18); // Enlarged font
    pdf.setTextColor(...C_ORANGE);
    pdf.text(infoAsesor.nombre.toUpperCase(), (MX + PAGE_W / 2) / 2, footerY, { align: "center" });

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12); // Enlarged font
    pdf.setTextColor(...C_DIM_TEXT);
    pdf.text("Ejecutivo Comercial", (MX + PAGE_W / 2) / 2, footerY + 6, { align: "center" });

    // Right Column: Contact details
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14); // Enlarged font
    pdf.setTextColor(...C_DARK_BLUE);
    pdf.text(infoAsesor.telefono || "Contacto Oficial", (PAGE_W / 2 + (PAGE_W - MX)) / 2, footerY, { align: "center" });

    if (infoAsesor.correo) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11); // Enlarged font
      pdf.setTextColor(...C_DIM_TEXT);
      pdf.text(infoAsesor.correo, (PAGE_W / 2 + (PAGE_W - MX)) / 2, footerY + 6, { align: "center" });
    }

    // ================= PAGE 2 (FICHA TÉCNICA) =================
    // Requirement 4: "y en la 2da hoja aumentemos un poco mas el tamaño de la letra"
    pdf.addPage();
    drawPageStructure();

    // Secondary Page Header
    const MX_P2 = 10;
    pdf.setDrawColor(...C_DARK_BLUE);
    pdf.setLineWidth(0.5);
    pdf.line(MX_P2, 24, 60, 24);
    pdf.line(152, 24, PAGE_W - MX_P2, 24);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(16); // Increased header size (Requirement 4)
    pdf.setTextColor(...C_DARK_BLUE);
    pdf.text("FICHA TÉCNICA DE TU PLAN", PAGE_W / 2, 25, { align: "center" });

    // Masonry column calculations with 3 columns side-by-side
    const numCols = 3;
    const gap = 5;
    const colW = (PAGE_W - 2 * MX_P2 - gap * (numCols - 1)) / numCols;
    const colX = [MX_P2, MX_P2 + colW + gap, MX_P2 + 2 * (colW + gap)];
    let colY = Array(numCols).fill(35);
    const topLimit = 35;
    const bottomLimit = PAGE_H - 15;

    // Get active submodules of plan + added adicionales
    const modulosBase = MODULOS_POR_TIER[plan.tier] || [];
    const modulosParaDibujar = [...modulosBase];
    adicionalesAgregados.forEach(item => {
      if (!modulosParaDibujar.includes(item.nombre) && DETALLE_SUBMODULOS[item.nombre]) {
        modulosParaDibujar.push(item.nombre);
      }
    });

    // Sub-render block measuring height (Compact layout)
    const medirBloque = (moduloClave: string) => {
      let h = 10; // Header margin
      const items = DETALLE_SUBMODULOS[moduloClave] || [];

      items.forEach(it => {
        if (it.startsWith("##")) {
          const subText = it.replace("##", "").toUpperCase();
          const subLines = pdf.splitTextToSize(subText, colW - 5);
          h += subLines.length * 3.5 + 3;
        } else {
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(7.5);
          const lines = pdf.splitTextToSize(it, colW - 7);
          h += lines.length * 3.8 + 1.0; 
        }
      });
      return h + 4;
    };

    // Draw module block inside masonry (Compact and wider)
    const drawModuleBlock = (moduloClave: string, x: number, y: number) => {
      const items = DETALLE_SUBMODULOS[moduloClave] || [];
      const startY = y;

      // Module Heading (Dark Blue)
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9.5);
      pdf.setTextColor(...C_DARK_BLUE);
      pdf.text(`MÓDULO ${moduloClave}`, x + 2, y + 4.5);

      // Separator line
      pdf.setDrawColor(...C_DARK_BLUE);
      pdf.setLineWidth(0.3);
      pdf.line(x + 2, y + 6.5, x + colW - 2, y + 6.5);

      y += 10;

      items.forEach(it => {
        if (it.startsWith("##")) {
          // Inner section subheading (Darker Orange - Requirement 5)
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(8.0);
          pdf.setTextColor(...C_DARK_ORANGE);
          const subText = it.replace("##", "").toUpperCase();
          const subLines = pdf.splitTextToSize(subText, colW - 5);
          subLines.forEach((sLine: string, sIdx: number) => {
            pdf.text(sLine, x + 2, y + 2.5 + (sIdx * 3.5));
          });
          y += subLines.length * 3.5 + 3;
        } else {
          // Bullet point (Body color, with dark orange bullets)
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(7.5);
          pdf.setTextColor(...C_DIM_TEXT);

          pdf.setFillColor(...C_DARK_ORANGE); // Dark orange bullet
          pdf.circle(x + 2.5, y + 1.2, 0.6, "F");

          const lines = pdf.splitTextToSize(it, colW - 7);
          lines.forEach((line: string, index: number) => {
            pdf.text(line, x + 4.5, y + 1.5 + (index * 3.8));
          });
          y += lines.length * 3.8 + 1.0;
        }
      });

      // Draw subtle border of the card in Dark Blue
      pdf.setDrawColor(...C_DARK_BLUE);
      pdf.setLineWidth(0.25);
      pdf.roundedRect(x, startY, colW, (y - startY) + 2, 1.5, 1.5, "S");

      return y + 5;
    };

    // Distribute module blocks inside columns
    modulosParaDibujar.forEach(modClave => {
      // Find column with minimum height
      let targetColIdx = 0;
      for (let i = 1; i < numCols; i++) {
        if (colY[i] < colY[targetColIdx]) {
          targetColIdx = i;
        }
      }

      const blockHeight = medirBloque(modClave);
      if (colY[targetColIdx] + blockHeight > bottomLimit) {
        // Page overflow, add new page
        pdf.addPage();
        drawPageStructure();
        // Reset column tracker
        colY = Array(numCols).fill(topLimit);
        targetColIdx = 0;
      }

      const endY = drawModuleBlock(modClave, colX[targetColIdx], colY[targetColIdx]);
      colY[targetColIdx] = endY;
    });

    // 8. Partner status section inside page 2 if Ilimitadas
    if (esSocioEstrategico) {
      const successGreen: [number, number, number] = [0, 180, 110];
      const maxColY = Math.max(...colY);
      let badgeY = maxColY + 5;
      const badgeH = 40;

      if (badgeY + badgeH > bottomLimit) {
        pdf.addPage();
        drawPageStructure();
        badgeY = topLimit;
      }

      pdf.setDrawColor(...successGreen);
      pdf.setLineWidth(0.6);
      pdf.roundedRect(MX_P2, badgeY, PAGE_W - 2 * MX_P2, badgeH, 3, 3, "S");

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(13); // Enlarged font
      pdf.setTextColor(...successGreen);
      pdf.text("¡FELICIDADES! ERES SOCIO ESTRATÉGICO UPCONTA", PAGE_W / 2, badgeY + 10, { align: "center" });

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9.5); // Enlarged font
      pdf.setTextColor(...C_DARK_BLUE);
      const txt = "Con este plan distribuyes Firmas Electrónicas junto a nuestra certificadora ANF con 50% DE DESCUENTO y comisionas hasta un 30% por cada plan que refieras.";
      const linesTxt = pdf.splitTextToSize(txt, PAGE_W - 2 * MX_P2 - 20);
      pdf.text(linesTxt, PAGE_W / 2, badgeY + 18, { align: "center" });

      pdf.setFont("helvetica", "bolditalic");
      pdf.setFontSize(9.5); // Enlarged font
      pdf.setTextColor(...C_DARK_ORANGE);
      pdf.text("¡Haz crecer tu negocio junto a nosotros!", PAGE_W / 2, badgeY + 18 + (linesTxt.length * 4) + 5, { align: "center" });
    }

    // Save
    pdf.save(`Propuesta-UpConta-${nombre.trim().toUpperCase().replace(/\s+/g, "-") || "Cliente"}.pdf`);
    setPdfSuccess(true);
    setTimeout(() => setPdfSuccess(false), 5000);
  };

  return (
    <div className="min-h-screen bg-slate-200/70 text-brand-blue flex flex-col items-center py-8 px-4 md:px-8">
      {/* Container */}
      <div className="w-full max-w-7xl bg-white border border-slate-300/60 shadow-2xl rounded-none p-6 md:p-12 relative overflow-hidden border-t-8 border-brand-blue">
        
        {/* Subtle orange design corner bars */}
        <div className="absolute top-0 right-0 w-40 h-2 bg-brand-orange"></div>
        <div className="absolute bottom-0 left-0 w-40 h-2 bg-brand-blue"></div>

        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-center gap-6 border-b-2 border-brand-blue/10 pb-8 mb-10">
          <div className="text-center md:text-left">
            <h1 id="app-title" className="text-4xl md:text-5xl font-black tracking-tight leading-none">
              <span className="text-brand-orange">UP</span><span className="text-brand-blue ml-1">CONTA</span>
            </h1>
            <p className="text-brand-orange-dark text-xs font-black uppercase mt-2 tracking-widest">
              COTIZADOR PROFESIONAL Y PERSONALIZADOR DE MÓDULOS
            </p>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 border-2 border-brand-blue/15 px-5 py-3 shadow-sm rounded-none">
            <Hash className="w-5 h-5 text-brand-orange-dark" />
            <div className="flex flex-col">
              <label htmlFor="numeroPropuesta" className="text-[10px] uppercase font-black text-brand-blue/60 leading-none mb-1 tracking-wider">
                Propuesta No.
              </label>
              <input
                id="numeroPropuesta"
                type="text"
                placeholder="0001"
                value={numeroPropuesta}
                onChange={(e) => setNumeroPropuesta(e.target.value)}
                className="bg-transparent border-none text-brand-blue font-extrabold text-lg focus:ring-0 focus:outline-none p-0 w-24 placeholder-slate-300"
              />
            </div>
          </div>
        </header>

        {/* Success Toast */}
        {pdfSuccess && (
          <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-4 rounded-xl flex items-center gap-3 shadow-md animate-fade-in">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
            <div>
              <p className="font-bold">¡Propuesta comercial generada con éxito!</p>
              <p className="text-sm opacity-90">El PDF ha sido compilado con la tipografía agrandada, el cliente en mayúsculas y la paleta corporativa azul marino.</p>
            </div>
          </div>
        )}

        {/* 2 Column Main Grid with equal 50/50 widths on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          
          {/* Left Column (Inputs and Customizer) */}
          <div className="space-y-8">
            
            {/* Section 1: Datos del Cliente */}
            <section className="bg-slate-50/60 border-l-4 border-brand-orange p-6 md:p-8 shadow-md rounded-none">
              <h2 className="text-xl font-black text-brand-blue flex items-center gap-2.5 mb-6 border-b border-brand-blue/10 pb-3 uppercase tracking-wider">
                <Building className="w-5 h-5 text-brand-orange" />
                Datos del Cliente
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="ruc" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                    RUC / Cédula
                  </label>
                  <input
                    id="ruc"
                    type="text"
                    maxLength={13}
                    placeholder="RUC o Cédula (Ecuador)"
                    value={ruc}
                    onChange={(e) => setRuc(e.target.value.replace(/[^0-9A-Za-z]/g, "").toUpperCase())}
                    className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-semibold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm"
                  />
                </div>

                <div>
                  <label htmlFor="nombre" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                    Nombre o Empresa
                  </label>
                  <input
                    id="nombre"
                    type="text"
                    placeholder="Escriba el nombre o empresa"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-bold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm"
                  />
                </div>

                <div>
                  <label htmlFor="nicho" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                    Nicho de Negocio
                  </label>
                  <select
                    id="nicho"
                    value={nicho}
                    onChange={(e) => setNicho(e.target.value)}
                    className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-semibold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm cursor-pointer"
                  >
                    <option value="">Seleccione un nicho (Opcional)</option>
                    {Object.keys(NICHOS_DATA).map((key) => (
                      <option key={key} value={key}>
                        {NICHOS_DATA[key].titulo}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="fecha" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                    Fecha de la Propuesta
                  </label>
                  <input
                    id="fecha"
                    type="date"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-semibold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm"
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Plan a Cotizar */}
            <section className="bg-slate-50/60 border-l-4 border-brand-orange p-6 md:p-8 shadow-md rounded-none md:min-h-[175px] flex flex-col justify-between">
              <div>
                <h2 className="text-xl font-black text-brand-blue flex items-center gap-2.5 mb-5 border-b border-brand-blue/10 pb-3 uppercase tracking-wider">
                  <BookOpen className="w-5 h-5 text-brand-orange" />
                  Plan a Cotizar
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="tipoPlan" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                      Categoría de Software
                    </label>
                    <select
                      id="tipoPlan"
                      value={tipoPlan}
                      onChange={(e) => setTipoPlan(e.target.value as "facturacion" | "erp" | "contador")}
                      className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-bold uppercase tracking-wide focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm cursor-pointer text-sm"
                    >
                      <option value="facturacion">Planes Facturación</option>
                      <option value="erp">Planes ERP Contable</option>
                      <option value="contador">Planes Contador</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="plan" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                      Seleccione Plan
                    </label>
                    <select
                      id="plan"
                      value={planIndex}
                      onChange={(e) => setPlanIndex(Number(e.target.value))}
                      className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-bold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm cursor-pointer text-sm"
                    >
                      {PLANES_DATA[tipoPlan].map((p, idx) => (
                        <option key={idx} value={idx}>
                          {p.nombre} (${p.precio.toFixed(2)} Anual)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Dynamic plan info bubble */}
              {plan && plan.modulos && (
                <div className="mt-4 bg-brand-blue/5 border-l-2 border-brand-orange px-4 py-2 flex items-start gap-2.5 text-xs rounded-none">
                  <Info className="w-4 h-4 text-brand-orange mt-0.5 flex-shrink-0" />
                  <div className="text-brand-blue/85 font-semibold leading-relaxed">
                    Inclusión Base: {" "}
                    <span className="font-bold text-brand-blue">{plan.modulos.find(m => /comprobante/i.test(m)) || "Comprobantes estándar"}</span>
                    {" • "}
                    <span className="font-bold text-brand-blue">{plan.modulos.find(m => /usuario/i.test(m)) || "1 Usuario"}</span>
                    {tipoPlan !== "contador" && (
                      <>
                        {" • "}
                        <span className="font-bold text-brand-blue">
                          {plan.tier === "erp_premium" ? "3 Empresas RUC" : "1 Empresa RUC"}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Section 3: Módulos Adicionales */}
            <section className="bg-slate-50/60 border-l-4 border-brand-blue p-6 md:p-8 shadow-md rounded-none">
              <h2 className="text-xl font-black text-brand-blue flex items-center gap-2.5 mb-6 border-b border-brand-blue/10 pb-3 uppercase tracking-wider">
                <Plus className="w-5 h-5 text-brand-orange" />
                Módulos Adicionales
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
                <div className="md:col-span-6">
                  <label htmlFor="adicional" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                    Módulo Adicional
                  </label>
                  <select
                    id="adicional"
                    value={adicionalSelect}
                    onChange={(e) => setAdicionalSelect(e.target.value)}
                    className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-semibold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm cursor-pointer"
                  >
                    {getAdicionalOptions().map((opt, i) => (
                      <option key={i} value={opt.valor}>
                        {opt.texto}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label htmlFor="cantidad" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                    Cantidad
                  </label>
                  <input
                    id="cantidad"
                    type="number"
                    min={1}
                    value={adicionalCantidad}
                    onChange={(e) => setAdicionalCantidad(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-bold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm text-center"
                  />
                </div>

                <div className="md:col-span-3">
                  <button
                    type="button"
                    onClick={handleAgregarAdicional}
                    className="w-full bg-brand-orange text-white hover:bg-brand-orange-dark font-black px-4 py-3.5 rounded-none flex items-center justify-center gap-2 shadow-md transition cursor-pointer uppercase tracking-wider text-xs"
                  >
                    <Plus className="w-4 h-4" />
                    Agregar
                  </button>
                </div>
              </div>

              {/* Added items list */}
              {adicionalesAgregados.length > 0 && (
                <div className="mt-6 border border-slate-300 rounded-none overflow-hidden shadow-sm bg-white">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-brand-blue text-white text-xs uppercase font-black tracking-wider text-left border-b border-slate-300">
                        <th className="p-4 border-r border-white/10">Módulo</th>
                        <th className="p-4 text-center border-r border-white/10">Cant.</th>
                        <th className="p-4 text-right border-r border-white/10">Precio Unit.</th>
                        <th className="p-4 text-right border-r border-white/10">Total</th>
                        <th className="p-4 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm font-semibold">
                      {adicionalesAgregados.map((item, index) => {
                        let text = tituloModulo(item.nombre);
                        if (COMPROBANTES_ADICIONALES_CONTADOR[item.nombre]) {
                          text += ` ${COMPROBANTES_ADICIONALES_CONTADOR[item.nombre]}`;
                        }
                        return (
                          <tr key={index} className="hover:bg-slate-50/75 transition-colors">
                            <td className="p-4 text-brand-blue font-bold uppercase">{text}</td>
                            <td className="p-4 text-center text-slate-700">{item.cantidad}</td>
                            <td className="p-4 text-right text-slate-700">${item.precio.toFixed(2)}</td>
                            <td className="p-4 text-right text-brand-blue font-black">${(item.precio * item.cantidad).toFixed(2)}</td>
                            <td className="p-4 text-center">
                              <button
                                type="button"
                                onClick={() => handleEliminarAdicional(index)}
                                className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-none border border-transparent hover:border-red-200 transition"
                                title="Eliminar adicional"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Right Column (Sticky Summary Box) */}
          <div className="lg:sticky lg:top-6 space-y-8">
            
            {/* Section 1: Asesor */}
            <section className="bg-slate-50/60 border-l-4 border-brand-blue p-6 md:p-8 shadow-md rounded-none md:min-h-[175px] flex flex-col justify-between">
              <div>
                <h2 className="text-xl font-black text-brand-blue flex items-center gap-2.5 mb-5 border-b border-brand-blue/10 pb-3 uppercase tracking-wider">
                  <User className="w-5 h-5 text-brand-orange" />
                  Asesor Comercial
                </h2>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="asesor" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                      Asesor Asignado
                    </label>
                    <select
                      id="asesor"
                      value={asesorSelect}
                      onChange={(e) => setAsesorSelect(e.target.value)}
                      className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-semibold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm cursor-pointer"
                    >
                      <option value="">Selecciona un asesor comercial</option>
                      {Object.keys(ASESORES_DATA).map((key) => (
                        <option key={key} value={key}>
                          {ASESORES_DATA[key].nombre}
                        </option>
                      ))}
                      <option value="otro">Asesor Independiente / Otro</option>
                    </select>
                  </div>

                  {asesorSelect === "otro" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in pt-1">
                      <div>
                        <label htmlFor="otroNombre" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                          Nombre del Asesor
                        </label>
                        <input
                          id="otroNombre"
                          type="text"
                          placeholder="Nombre completo"
                          value={asesorOtroNombre}
                          onChange={(e) => setAsesorOtroNombre(e.target.value)}
                          className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-semibold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="otroTelefono" className="block text-xs font-black text-brand-blue/80 uppercase tracking-wider mb-2">
                          Teléfono de Contacto
                        </label>
                        <input
                          id="otroTelefono"
                          type="text"
                          placeholder="E.g. +593 999 999 999"
                          value={asesorOtroTelefono}
                          onChange={(e) => setAsesorOtroTelefono(e.target.value)}
                          className="w-full bg-white border-2 border-slate-300 rounded-none px-4 py-3 text-brand-blue font-semibold focus:border-brand-blue focus:ring-0 outline-none transition shadow-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
            
            {/* Resumen de Propuesta Card */}
            <div className="bg-white border border-slate-300/80 rounded-none p-6 md:p-8 shadow-2xl border-t-8 border-brand-orange">
              <h3 className="text-sm font-black uppercase text-brand-blue tracking-widest mb-6 border-b border-brand-blue/10 pb-3">
                Resumen de Propuesta
              </h3>

              <div className="space-y-4">
                {/* Plan Cost */}
                <div className="flex justify-between items-center text-brand-blue">
                  <span className="font-extrabold text-sm uppercase tracking-wider">Costo de Plan ({plan.nombre}):</span>
                  <span className="font-black text-base">${precioPlan.toFixed(2)}</span>
                </div>

                {/* Plan Discount Input */}
                <div className="flex justify-between items-center gap-4 bg-slate-50 p-2.5 rounded-none border border-slate-250">
                  <span className="text-[10px] font-black text-brand-blue/80 uppercase tracking-wider">
                    Descuento Plan (%):
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={descuentoPlanPct}
                      onChange={(e) => setDescuentoPlanPct(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                      className="w-16 bg-white border border-slate-300 rounded-none text-center px-2 py-1 text-sm font-bold text-brand-blue outline-none focus:border-brand-blue focus:ring-0"
                    />
                    <span className="text-sm font-bold text-brand-orange-dark">-${valorDescPlan.toFixed(2)}</span>
                  </div>
                </div>

                <hr className="border-slate-200 my-2" />

                {/* Adicionales Cost */}
                <div className="flex justify-between items-center text-brand-blue">
                  <span className="font-extrabold text-sm uppercase tracking-wider">Módulos Adicionales:</span>
                  <span className="font-black text-base">${totalAdicionales.toFixed(2)}</span>
                </div>

                {/* Adicionales Discount Input */}
                <div className="flex justify-between items-center gap-4 bg-slate-50 p-2.5 rounded-none border border-slate-250">
                  <span className="text-[10px] font-black text-brand-blue/80 uppercase tracking-wider">
                    Descuento Adicionales (%):
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={descuentoAdicionalesPct}
                      onChange={(e) => setDescuentoAdicionalesPct(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                      className="w-16 bg-white border border-slate-300 rounded-none text-center px-2 py-1 text-sm font-bold text-brand-blue outline-none focus:border-brand-blue focus:ring-0"
                    />
                    <span className="text-sm font-bold text-brand-orange-dark">-${valorDescAdic.toFixed(2)}</span>
                  </div>
                </div>

                <hr className="border-slate-200 my-2" />

                {/* Subtotal Neto (with nice light background highlight) */}
                <div className="bg-brand-blue text-white rounded-none p-4 flex justify-between items-center shadow-md">
                  <span className="font-black text-xs uppercase tracking-widest">Subtotal Neto:</span>
                  <span className="font-black text-xl">${subtotal.toFixed(2)}</span>
                </div>

                {/* IVA */}
                <div className="flex justify-between items-center text-slate-500 text-sm">
                  <span className="font-bold uppercase tracking-wider text-xs">IVA (15%):</span>
                  <span className="font-bold text-brand-blue">${iva.toFixed(2)}</span>
                </div>

                {/* Final Annual Total (Orange styled highlight) */}
                <div className="border-t-2 border-dashed border-brand-blue/20 pt-4 mt-4 flex justify-between items-center">
                  <span className="text-brand-orange-dark font-black text-lg uppercase tracking-wider">Total Anual:</span>
                  <span className="text-brand-orange-dark font-black text-3xl">${totalAnual.toFixed(2)}</span>
                </div>
              </div>

              {/* Partner Promotion details */}
              {esSocioEstrategico && (
                <div className="mt-6 bg-emerald-50 border-l-4 border-emerald-500 rounded-none p-5 text-emerald-950 text-xs leading-relaxed shadow-sm animate-fade-in">
                  <div className="flex items-center gap-2 mb-2">
                    <Award className="w-5 h-5 text-emerald-600 flex-shrink-0 animate-pulse" />
                    <span className="font-black uppercase tracking-wider">¡Socio Estratégico Activo!</span>
                  </div>
                  <p className="mb-2 font-medium">Este plan habilita el estatus exclusivo de distribuidor de <strong>Firmas Electrónicas</strong>.</p>
                  <ul className="list-disc pl-4 space-y-1 font-bold">
                    <li>50% de Descuento en firmas ANF.</li>
                    <li>Hasta 30% de Comisión en referidos.</li>
                  </ul>
                </div>
              )}

              {/* Generate PDF Trigger button */}
              <button
                type="button"
                onClick={handleGenerarPDF}
                className="w-full mt-6 bg-brand-blue hover:bg-brand-blue/90 text-white font-black text-sm uppercase tracking-widest py-4.5 px-6 rounded-none flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer"
              >
                <FileDown className="w-5 h-5" />
                Generar Propuesta PDF
              </button>
            </div>
          </div>
        </div>

        {/* Ficha Técnica Section (Rendered dynamically below the main grid for review) */}
        <div className="mt-16 border-t-2 border-slate-200 pt-10">
          <h3 className="text-2xl md:text-3xl font-black text-brand-blue tracking-tight mb-2 uppercase">
            Ficha Técnica de tu Plan (Visualización)
          </h3>
          <p className="text-slate-500 font-medium text-sm mb-8">
            Estructura de módulos incluidos en la propuesta impresa. Los módulos adicionales agregados se acoplan automáticamente.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Base modules mapping */}
            {MODULOS_POR_TIER[plan.tier]?.map((clave) => {
              const items = DETALLE_SUBMODULOS[clave] || [];
              return (
                <div key={clave} className="bg-white border-2 border-slate-300/80 rounded-none p-6 shadow-md hover:border-brand-blue transition-colors">
                  <h4 className="text-brand-blue font-black text-sm uppercase tracking-wider border-b border-brand-blue/10 pb-3 mb-4">
                    MÓDULO {clave}
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-700 font-semibold">
                    {items.map((it, idx) => {
                      if (it.startsWith("##")) {
                        return (
                          <li key={idx} className="text-brand-orange-dark font-black uppercase mt-4 tracking-wider text-[8.5px] border-b border-slate-100 pb-1 break-words">
                            {it.replace("##", "")}
                          </li>
                        );
                      }
                      return (
                        <li key={idx} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-brand-orange flex-shrink-0 mt-0.5" />
                          <span>{it}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}

            {/* Added adicionales modules mapping */}
            {adicionalesAgregados.map((item) => {
              if (MODULOS_POR_TIER[plan.tier]?.includes(item.nombre)) return null;
              const items = DETALLE_SUBMODULOS[item.nombre] || [];
              if (items.length === 0) return null;
              return (
                <div key={item.nombre} className="bg-white border-2 border-brand-orange/30 rounded-none p-6 shadow-md border-dashed hover:border-brand-orange transition-colors">
                  <h4 className="text-brand-blue font-black text-sm uppercase tracking-wider border-b border-brand-blue/10 pb-3 mb-4 flex items-center justify-between">
                    <span>MÓDULO {item.nombre}</span>
                    <span className="text-[10px] bg-brand-orange text-white font-black px-2 py-0.5 uppercase tracking-wider">Adicional</span>
                  </h4>
                  <ul className="space-y-2 text-xs text-brand-blue/90 font-semibold">
                    {items.map((it, idx) => {
                      if (it.startsWith("##")) {
                        return (
                          <li key={idx} className="text-brand-orange-dark font-black uppercase mt-4 tracking-wider text-[8.5px] border-b border-slate-100 pb-1 break-words">
                            {it.replace("##", "")}
                          </li>
                        );
                      }
                      return (
                        <li key={idx} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-brand-orange flex-shrink-0 mt-0.5" />
                          <span>{it}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
