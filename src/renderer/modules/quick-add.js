// Quick Review - Quick Add modal: open/close, tags, image dropzone, and save.
// Methods are mixed into App.prototype; `this` is the App instance.

Object.assign(App.prototype, {
  // MARK: - Quick Add Modal

  openQuickAddModal() {
    this.recordInputTitle.value = '';
    this.recordInputDesc.value = '';
    this.modalTags = this.getLastUsedTags();
    this.renderModalTags();

    this.modalImage = {
      dataUrl: null,
      buffer: null,
      extension: 'png',
      removeExisting: false
    };
    this.renderDropzone();

    this.modalRecord.classList.remove('hidden');
    setTimeout(() => this.recordInputTitle.focus(), 50);

    // Auto-check if clipboard has an image
    this.checkClipboardForImageOnOpen();
  },

  async checkClipboardForImageOnOpen() {
    const clip = await window.api.readClipboardImage();
    if (clip && clip.dataUrl && !this.modalImage.dataUrl) {
      this.modalImage = {
        dataUrl: clip.dataUrl,
        buffer: clip.buffer,
        extension: clip.extension || 'png',
        removeExisting: false
      };
      this.renderDropzone();
    }
  },

  closeRecordModal() {
    this.modalRecord.classList.add('hidden');
  },

  renderModalTags() {
    this.recordTagsChips.innerHTML = '';
    (this.modalTags || []).forEach(tag => {
      const lowerTag = String(tag).trim().toLowerCase();
      const chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.innerHTML = `
        <span>${this.escapeHtml(lowerTag)}</span>
        <span class="tag-chip-remove" title="Remove tag">✕</span>
      `;
      chip.querySelector('.tag-chip-remove').addEventListener('click', (e) => {
        e.stopPropagation();
        this.modalTags = (this.modalTags || []).filter(t => t.trim().toLowerCase() !== lowerTag);
        this.renderModalTags();
      });
      this.recordTagsChips.appendChild(chip);
    });
  },

  renderDropzone() {
    if (this.modalImage.dataUrl && !this.modalImage.removeExisting) {
      this.dropzoneEmpty.classList.add('hidden');
      this.dropzonePreview.classList.remove('hidden');
      this.dropzoneImg.src = this.modalImage.dataUrl;
    } else {
      this.dropzoneEmpty.classList.remove('hidden');
      this.dropzonePreview.classList.add('hidden');
      this.dropzoneImg.src = '';
    }
  },

  async saveRecordFromModal(addAnother = false) {
    const title = this.recordInputTitle.value.trim();
    if (!title) {
      this.recordInputTitle.focus();
      return;
    }

    const active = this.getActiveSet();
    if (!active) return;

    const now = new Date().toISOString();

    let imageFileName = null;
    if (this.modalImage.buffer) {
      imageFileName = await window.api.saveImage(
        active.folderName,
        this.modalImage.buffer,
        this.modalImage.extension
      );
    }

    const maxSort = active.records.reduce((max, r) => Math.max(max, r.sortOrder ?? 0), -1);
    const shortId = await window.api.generateShortId(now);
    const normalizedTags = (this.modalTags || []).map(t => String(t).trim().toLowerCase());
    const newRecord = {
      id: `rec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      shortId: shortId,
      title: title,
      description: this.recordInputDesc.value,
      tags: normalizedTags,
      imageFileName: imageFileName,
      createdAt: now,
      modifiedAt: now,
      sortOrder: maxSort + 1
    };

    active.records.push(newRecord);
    this.selectedRecordId = newRecord.id;

    // Default future new entries to the tags used on this entry
    this.lastUsedTags = [...normalizedTags];
    this.saveSettings();

    active.modifiedAt = now;
    await window.api.saveSet(active);

    if (addAnother) {
      this.recordInputTitle.value = '';
      this.recordInputDesc.value = '';
      this.modalTags = this.getLastUsedTags();
      this.renderModalTags();
      this.modalImage = { dataUrl: null, buffer: null, extension: 'png', removeExisting: false };
      this.renderDropzone();
      this.recordInputTitle.focus();
      this.renderAll();
    } else {
      this.closeRecordModal();
      this.renderAll();
    }
  },

  async handleModalPasteImageAction() {
    const clip = await window.api.readClipboardImage();
    if (clip && clip.dataUrl) {
      this.modalImage = {
        dataUrl: clip.dataUrl,
        buffer: clip.buffer,
        extension: clip.extension || 'png',
        removeExisting: false
      };
      this.renderDropzone();
    } else {
      alert('No image found on clipboard. Copy a screenshot or image first!');
    }
  },

  async handleModalBrowseImageAction() {
    const result = await window.api.openImageFileDialog();
    if (result && result.dataUrl) {
      this.modalImage = {
        dataUrl: result.dataUrl,
        buffer: result.buffer,
        extension: result.extension,
        removeExisting: false
      };
      this.renderDropzone();
    }
  },
});
