"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  ImagePlus,
  Link2,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from "lucide-react";
import {
  BrandLogo,
  CustomPromptLogo,
  extractDomainFromUrl,
  PRESET_BRAND_OPTIONS,
  type BrandKind,
} from "@/components/ui/brand-logos";
import { contentCategories, type ContentCategory } from "@/lib/content-opportunities";
import {
  normalizePromptLinkItem,
  normalizePromptLinkUrl,
  resizeImageFileToDataUrl,
  type PromptLinkCategory,
  type PromptLinkItem,
  type PromptLogoMode,
} from "@/lib/prompt-links";

const FILTER_TABS: { key: PromptLinkCategory; label: string; code: string }[] = [
  { key: "Todas", label: "Todas", code: "00" },
  ...contentCategories.map((cat, index) => ({
    key: cat as PromptLinkCategory,
    label: cat,
    code: `0${index + 1}`,
  })),
];

const COLOR_SWATCHES = [
  { label: "Por defecto", value: "" },
  { label: "Negro Ink", value: "#11110f" },
  { label: "Azul BotViral", value: "#2147ff" },
  { label: "Verde ChatGPT", value: "#10a37f" },
  { label: "Violeta IA", value: "#7c3aed" },
  { label: "Naranja Editorial", value: "#da572a" },
  { label: "Rojo Coral", value: "#e11d48" },
  { label: "Cian", value: "#0284c7" },
  { label: "Blanco", value: "#ffffff" },
];

export function SectionsPage({
  promptLinks,
  initialCategory,
  onSaveLinks,
  notify,
}: {
  promptLinks: PromptLinkItem[];
  initialCategory?: PromptLinkCategory;
  onSaveLinks: (nextLinks: PromptLinkItem[]) => void;
  notify: (message: string) => void;
}) {
  const [selectedFilter, setSelectedFilter] = useState<PromptLinkCategory>(
    initialCategory ?? "Todas",
  );
  const [editingItem, setEditingItem] = useState<PromptLinkItem | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);

  useEffect(() => {
    if (initialCategory) {
      setSelectedFilter(initialCategory);
    }
  }, [initialCategory]);

  const filteredLinks = useMemo(() => {
    if (selectedFilter === "Todas") return promptLinks;
    return promptLinks.filter(
      (item) => item.category === selectedFilter || item.category === "Todas",
    );
  }, [promptLinks, selectedFilter]);

  async function handleCopyUrl(url: string, title: string) {
    try {
      await navigator.clipboard.writeText(url);
      notify(`Enlace de «${title}» copiado.`);
    } catch {
      notify("No se pudo copiar automáticamente.");
    }
  }

  function handleDelete(item: PromptLinkItem) {
    const next = promptLinks.filter((current) => current.id !== item.id);
    onSaveLinks(next);
    notify(`Botón «${item.title}» eliminado.`);
  }

  function handleSaveItem(saved: PromptLinkItem) {
    const exists = promptLinks.some((item) => item.id === saved.id);
    const next = exists
      ? promptLinks.map((item) => (item.id === saved.id ? saved : item))
      : [...promptLinks, saved];
    onSaveLinks(next);
    setEditingItem(null);
    setCreatingNew(false);
    notify(exists ? `Botón «${saved.title}» actualizado.` : `Botón «${saved.title}» añadido.`);
  }

  function openCreateModal() {
    setEditingItem(null);
    setCreatingNew(true);
  }

  return (
    <>
      <section className="page-title new-page-title">
        <div>
          <span className="eyebrow">HUB DE SISTEMAS DE PROMPTS / ACCESOS DIRECTOS</span>
          <h1>
            Secciones<span className="title-period">.</span>
          </h1>
          <p className="subtitle">
            Añade botones con enlaces directos a tus sistemas de prompts (ChatGPT, GPTs personalizados, Google Flow o cualquier web) y personalízalos con el logo que quieras.
          </p>
        </div>
        <div className="page-title-right-actions">
          <div className="date-stamp">
            <span>BOTONES ACTIVOS</span>
            <b>
              {String(filteredLinks.length).padStart(2, "0")}{" "}
              <small>/ {String(promptLinks.length).padStart(2, "0")} TOTAL</small>
            </b>
          </div>
          <button type="button" className="button primary" onClick={openCreateModal}>
            <Plus size={15} /> Añadir botón con enlace
          </button>
        </div>
      </section>

      <div className="section-filter-bar">
        <div className="category-tabs" role="tablist" aria-label="Filtrar botones por sección">
          {FILTER_TABS.map((tab) => (
            <button
              type="button"
              key={tab.key}
              role="tab"
              aria-selected={selectedFilter === tab.key}
              className={selectedFilter === tab.key ? "active" : ""}
              onClick={() => setSelectedFilter(tab.key)}
            >
              <span>{tab.code}</span>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="section-date-controls">
          <button
            type="button"
            className="button secondary compact"
            onClick={openCreateModal}
          >
            <Plus size={14} /> Nuevo botón en{" "}
            {selectedFilter === "Todas" ? "Secciones" : selectedFilter}
          </button>
        </div>
      </div>

      <div className="opportunities-list-head">
        <span>
          ENLACES DIRECTOS A SISTEMAS DE PROMPTS /{" "}
          {selectedFilter === "Todas" ? "TODAS LAS SECCIONES" : selectedFilter.toUpperCase()}
        </span>
        <span>
          {filteredLinks.length} {filteredLinks.length === 1 ? "BOTÓN CONFIGURADO" : "BOTONES CONFIGURADOS"} · LOGO PERSONALIZABLE
        </span>
      </div>

      <div className="prompt-links-grid">
        {filteredLinks.map((item) => {
          const href = normalizePromptLinkUrl(item.url);
          const domain = extractDomainFromUrl(href) || href;
          return (
            <article className="prompt-link-card" key={item.id}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="prompt-link-launch"
                title={`Abrir ${item.title} (${href})`}
              >
                <CustomPromptLogo
                  logoMode={item.logoMode}
                  presetBrand={item.presetBrand}
                  customLogoUrl={item.customLogoUrl}
                  badgeText={item.badgeText}
                  bgColor={item.bgColor}
                  siteUrl={href}
                  title={item.title}
                  size="lg"
                />

                <div className="prompt-link-body">
                  <div className="prompt-link-meta">
                    <span className="prompt-link-section-pill">
                      {item.category === "Todas" ? "GLOBAL · TODAS" : item.category.toUpperCase()}
                    </span>
                    <span className="prompt-link-domain">
                      <Globe size={11} /> {domain}
                    </span>
                  </div>
                  <h2>{item.title}</h2>
                  {item.description ? (
                    <p>{item.description}</p>
                  ) : (
                    <p className="prompt-link-url-fallback">{href}</p>
                  )}
                </div>

                <span className="prompt-link-open-badge">
                  <span>Abrir</span>
                  <ArrowUpRight size={16} />
                </span>
              </a>

              <div className="prompt-link-actions">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="prompt-link-action-primary"
                >
                  <ArrowUpRight size={13} /> Ir al sistema
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyUrl(href, item.title)}
                  title="Copiar URL"
                >
                  <Copy size={13} /> Copiar enlace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreatingNew(false);
                    setEditingItem(item);
                  }}
                  title="Editar botón y logo"
                >
                  <Pencil size={13} /> Editar / Logo
                </button>
                <button
                  type="button"
                  className="prompt-link-delete-btn"
                  onClick={() => handleDelete(item)}
                  title="Eliminar botón"
                  aria-label={`Eliminar ${item.title}`}
                >
                  <Trash2 size={13} /> Eliminar
                </button>
              </div>
            </article>
          );
        })}

        <button
          type="button"
          className="prompt-link-add-card"
          onClick={openCreateModal}
        >
          <span className="prompt-link-add-icon">
            <Plus size={24} />
          </span>
          <b>Añadir botón con enlace web</b>
          <small>
            Pon el enlace directo a tu ChatGPT, GPT personalizado, Google Flow o web de prompts y súbele o elígele cualquier logo.
          </small>
        </button>
      </div>

      {(creatingNew || editingItem) && (
        <PromptLinkEditorModal
          initialItem={editingItem}
          defaultCategory={selectedFilter}
          onClose={() => {
            setCreatingNew(false);
            setEditingItem(null);
          }}
          onSave={handleSaveItem}
          notify={notify}
        />
      )}
    </>
  );
}

function PromptLinkEditorModal({
  initialItem,
  defaultCategory,
  onClose,
  onSave,
  notify,
}: {
  initialItem: PromptLinkItem | null;
  defaultCategory: PromptLinkCategory;
  onClose: () => void;
  onSave: (item: PromptLinkItem) => void;
  notify: (message: string) => void;
}) {
  const isEditing = Boolean(initialItem);
  const [title, setTitle] = useState(initialItem?.title ?? "");
  const [url, setUrl] = useState(initialItem?.url ?? "https://");
  const [description, setDescription] = useState(initialItem?.description ?? "");
  const [category, setCategory] = useState<PromptLinkCategory>(
    initialItem?.category ?? defaultCategory ?? "Todas",
  );
  const [logoMode, setLogoMode] = useState<PromptLogoMode>(
    initialItem?.logoMode ?? "custom",
  );
  const [presetBrand, setPresetBrand] = useState<BrandKind>(
    initialItem?.presetBrand ?? "chatgpt",
  );
  const [customLogoUrl, setCustomLogoUrl] = useState(
    initialItem?.customLogoUrl ?? "",
  );
  const [badgeText, setBadgeText] = useState(initialItem?.badgeText ?? "GPT");
  const [bgColor, setBgColor] = useState(initialItem?.bgColor ?? "");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Selecciona un archivo de imagen válido (PNG, JPG, SVG, WEBP, GIF).");
      return;
    }
    setUploadingLogo(true);
    setError("");
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 128);
      setCustomLogoUrl(dataUrl);
      setLogoMode("custom");
      notify("Logo cargado correctamente.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo procesar la imagen.");
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Escribe un nombre para el botón.");
      return;
    }
    const normalizedUrl = normalizePromptLinkUrl(url);
    if (normalizedUrl === "https://" || !normalizedUrl.includes(".")) {
      setError("Introduce un enlace web válido (por ejemplo: https://chatgpt.com/...).");
      return;
    }

    const effectiveLogoMode: PromptLogoMode =
      logoMode === "custom" && !customLogoUrl.trim() ? "favicon" : logoMode;

    const now = new Date().toISOString();
    const saved = normalizePromptLinkItem({
      id: initialItem?.id ?? `link-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmedTitle,
      url: normalizedUrl,
      description: description.trim(),
      category,
      logoMode: effectiveLogoMode,
      presetBrand,
      customLogoUrl: customLogoUrl.trim(),
      badgeText: badgeText.trim() || trimmedTitle.slice(0, 3).toUpperCase(),
      bgColor,
      createdAt: initialItem?.createdAt ?? now,
      updatedAt: now,
    });

    onSave(saved);
  }

  const previewUrl = normalizePromptLinkUrl(url);
  const previewDomain = extractDomainFromUrl(previewUrl) || "tu-enlace.com";
  const effectivePreviewMode: PromptLogoMode =
    logoMode === "custom" && !customLogoUrl.trim() ? "preset" : logoMode;

  return (
    <div
      className="modal-backdrop new-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="new-editor prompt-link-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="prompt-link-editor-title"
        onSubmit={handleSubmit}
      >
        <div className="new-editor-head">
          <div>
            <span className="eyebrow">
              {isEditing ? "EDITAR BOTÓN DE ENLACE" : "NUEVO BOTÓN DE ENLACE"}
            </span>
            <h2 id="prompt-link-editor-title">
              {isEditing ? "Personalizar botón y logo" : "Añadir botón con enlace web"}
            </h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X size={17} />
          </button>
        </div>

        {/* Vista previa en tiempo real */}
        <div className="prompt-link-preview-box">
          <span className="eyebrow">VISTA PREVIA DEL BOTÓN</span>
          <div className="prompt-link-preview-card">
            <CustomPromptLogo
              logoMode={effectivePreviewMode}
              presetBrand={presetBrand}
              customLogoUrl={customLogoUrl}
              badgeText={badgeText}
              bgColor={bgColor}
              siteUrl={previewUrl}
              title={title || "Mi Sistema"}
              size="lg"
            />
            <div className="prompt-link-body">
              <div className="prompt-link-meta">
                <span className="prompt-link-section-pill">
                  {category === "Todas" ? "GLOBAL · TODAS" : category.toUpperCase()}
                </span>
                <span className="prompt-link-domain">
                  <Globe size={11} /> {previewDomain}
                </span>
              </div>
              <h3>{title.trim() || "Nombre de tu botón / sistema"}</h3>
              <p>{description.trim() || previewUrl}</p>
            </div>
            <span className="prompt-link-open-badge">
              <span>Abrir</span>
              <ArrowUpRight size={15} />
            </span>
          </div>
        </div>

        <div className="editor-row">
          <label>
            Nombre del botón
            <input
              value={title}
              maxLength={120}
              required
              placeholder="Ej: Radar Científico · ChatGPT"
              onChange={(event) => {
                setError("");
                setTitle(event.target.value);
              }}
            />
          </label>
          <label>
            Sección donde mostrarlo
            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as PromptLinkCategory)
              }
            >
              <option value="Todas">Todas las secciones (Global)</option>
              {(contentCategories as ContentCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  Solo en {cat} (y vista Todas)
                </option>
              ))}
            </select>
          </label>
        </div>

        <label>
          Enlace web (URL destino)
          <input
            type="text"
            value={url}
            required
            placeholder="https://chatgpt.com/g/... o cualquier dirección web"
            onChange={(event) => {
              setError("");
              setUrl(event.target.value);
            }}
          />
        </label>

        <label>
          Descripción o nota corta (opcional)
          <input
            value={description}
            maxLength={240}
            placeholder="Ej: Abre mi GPT paralelo que me genera los prompts listos"
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>

        <div className="logo-picker-section">
          <div className="logo-picker-head">
            <span className="eyebrow">LOGO DEL BOTÓN · ELIGE O SUBE EL QUE QUIERAS</span>
            <div className="logo-mode-tabs" role="tablist" aria-label="Tipo de logo">
              <button
                type="button"
                role="tab"
                aria-selected={logoMode === "custom"}
                className={logoMode === "custom" ? "active" : ""}
                onClick={() => setLogoMode("custom")}
              >
                <ImagePlus size={13} /> Subir imagen / URL
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={logoMode === "preset"}
                className={logoMode === "preset" ? "active" : ""}
                onClick={() => setLogoMode("preset")}
              >
                <Sparkles size={13} /> Logos integrados
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={logoMode === "favicon"}
                className={logoMode === "favicon" ? "active" : ""}
                onClick={() => setLogoMode("favicon")}
              >
                <Globe size={13} /> Icono de la web
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={logoMode === "badge"}
                className={logoMode === "badge" ? "active" : ""}
                onClick={() => setLogoMode("badge")}
              >
                <Type size={13} /> Texto / Emoji
              </button>
            </div>
          </div>

          {logoMode === "custom" && (
            <div className="logo-custom-panel">
              <div className="logo-upload-row">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only-file-input"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  className="button secondary"
                  disabled={uploadingLogo}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={14} />
                  {uploadingLogo
                    ? "Procesando imagen…"
                    : "Subir logo desde tu dispositivo (PNG, JPG, SVG, WEBP)"}
                </button>
                {customLogoUrl && (
                  <button
                    type="button"
                    className="button secondary compact"
                    onClick={() => setCustomLogoUrl("")}
                  >
                    Quitar imagen
                  </button>
                )}
              </div>

              <label>
                O pega la URL directa de cualquier imagen / logo
                <input
                  type="text"
                  value={customLogoUrl.startsWith("data:") ? "" : customLogoUrl}
                  placeholder={
                    customLogoUrl.startsWith("data:")
                      ? "Imagen subida desde tu dispositivo (lista para guardar)"
                      : "https://ejemplo.com/mi-logo.png"
                  }
                  onChange={(event) => {
                    setError("");
                    setCustomLogoUrl(event.target.value);
                  }}
                />
              </label>
              {customLogoUrl.startsWith("data:") && (
                <small className="logo-uploaded-hint">
                  <Check size={12} /> Imagen personalizada cargada desde tu dispositivo.
                </small>
              )}
            </div>
          )}

          {logoMode === "preset" && (
            <div className="logo-preset-grid">
              {PRESET_BRAND_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  className={`logo-preset-option ${presetBrand === opt.id ? "is-selected" : ""}`}
                  onClick={() => setPresetBrand(opt.id)}
                >
                  <BrandLogo brand={opt.id} size="sm" bgColor={bgColor || undefined} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          )}

          {logoMode === "favicon" && (
            <div className="logo-favicon-panel">
              <p>
                Se usará automáticamente el favicon oficial del dominio que pongas en el enlace (
                <code>{previewDomain}</code>).
              </p>
            </div>
          )}

          {logoMode === "badge" && (
            <div className="logo-badge-panel">
              <label>
                Iniciales o Emoji (1–3 caracteres)
                <input
                  value={badgeText}
                  maxLength={4}
                  placeholder="Ej: GPT, 🔬, 🎮, ⚡"
                  onChange={(event) => setBadgeText(event.target.value)}
                />
              </label>
            </div>
          )}

          <div className="logo-color-row">
            <span>Color de fondo del icono (opcional):</span>
            <div className="logo-color-swatches">
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  type="button"
                  key={swatch.label}
                  className={`color-swatch-btn ${bgColor === swatch.value ? "is-selected" : ""}`}
                  style={{
                    background:
                      swatch.value ||
                      "linear-gradient(135deg, #11110f 0%, #2147ff 50%, #10a37f 100%)",
                  }}
                  title={swatch.label}
                  aria-label={swatch.label}
                  onClick={() => setBgColor(swatch.value)}
                />
              ))}
              <label className="color-picker-custom" title="Elegir cualquier color">
                <input
                  type="color"
                  value={bgColor && bgColor.startsWith("#") ? bgColor : "#2147ff"}
                  onChange={(event) => setBgColor(event.target.value)}
                />
                <span>Color a medida</span>
              </label>
            </div>
          </div>
        </div>

        {error && (
          <p className="profile-error" role="alert">
            {error}
          </p>
        )}

        <div className="new-editor-foot">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="button primary">
            <Save size={14} /> {isEditing ? "Guardar cambios" : "Añadir botón"}
          </button>
        </div>
      </form>
    </div>
  );
}
