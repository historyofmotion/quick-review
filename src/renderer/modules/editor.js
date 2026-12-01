// Quick Review - Inline detail/editor pane: rendering, auto-save, record delete, and image paste/browse/remove.
// Methods are mixed into App.prototype; `this` is the App instance.

Object.assign(App.prototype, {
  // Direct Live Inline Detail & Editor Pane
  async renderDetailPane() {
    const record = this.getSelectedRecord();
    const active = this.getActiveSet();

    if (!record || !active) {
      this.detailEmpty.classList.remove('hidden');
      this.detailContent.classList.add('hidden');
      return;
    }

    this.detailEmpty.classList.add('hidden');
    this.detailContent.classList.remove('hidden');

    // 1. Title Input & Subtle Short ID
    this.detailInputTitle.value = record.title || '';
    if (record.shortId) {
      this.detailShortId.textContent = `#${record.shortId}`;
      this.detailShortId.classList.remove('hidden');
      this.detailShortId.onclick = () => this.copyShortId(record.shortId, this.detailShortId);
    } else {
      this.detailShortId.classList.add('hidden');
    }

    // 2. Description Textarea (Swapped: above image)
    this.detailTextareaDesc.value = record.description || '';

    // 3. Image Section (Compact box if empty)
    if (record.imageFileName) {
      this.detailImageEmpty.classList.add('hidden');
      this.detailImageWrapper.classList.remove('hidden');
      this.btnDetailRemoveImage.classList.remove('hidden');

      const cacheKey = `${active.folderName}/${record.imageFileName}`;
      let dataUrl = this.imageCache.get(cacheKey);

      if (!dataUrl) {
        dataUrl = await window.api.getImageDataUrl(active.folderName, record.imageFileName);
        if (dataUrl) this.imageCache.set(cacheKey, dataUrl);
      }

      if (dataUrl) {
        this.detailImagePreview.src = dataUrl;
        this.detailImageWrapper.onclick = () => this.openImageZoom(dataUrl);
      } else {
        this.detailImageEmpty.classList.remove('hidden');
        this.detailImageWrapper.classList.add('hidden');
        this.btnDetailRemoveImage.classList.add('hidden');
      }
    } else {
      this.detailImageEmpty.classList.remove('hidden');
      this.detailImageWrapper.classList.add('hidden');
      this.btnDetailRemoveImage.classList.add('hidden');
      this.detailImagePreview.src = '';
    }

    // 4. Tags Chips
    this.renderDetailTags(record);

    // 5. Timestamps
    this.detailCreatedAt.textContent = new Date(record.createdAt).toLocaleString();
    this.detailModifiedAt.textContent = new Date(record.modifiedAt).toLocaleString();
  },

  renderDetailTags(record) {
    this.detailTagsChips.innerHTML = '';
    (record.tags || []).forEach(tag => {
      const lowerTag = String(tag).trim().toLowerCase();
      const chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.innerHTML = `
        <span>${this.escapeHtml(lowerTag)}</span>
        <span class="tag-chip-remove" title="Remove tag">✕</span>
      `;
      chip.querySelector('.tag-chip-remove').addEventListener('click', (e) => {
        e.stopPropagation();
        record.tags = (record.tags || []).filter(t => t.trim().toLowerCase() !== lowerTag);
        this.renderDetailTags(record);
        this.triggerAutoSave();
        this.renderTagFilterBar();
        this.renderRecordsList();
      });
      this.detailTagsChips.appendChild(chip);
    });
  },

  // Auto-Save Trigger for live inline edits
  triggerAutoSave() {
    clearTimeout(this.saveDebounceTimer);
    this.saveDebounceTimer = setTimeout(async () => {
      const active = this.getActiveSet();
      const record = this.getSelectedRecord();
      if (!active || !record) return;

      record.modifiedAt = new Date().toISOString();
      active.modifiedAt = new Date().toISOString();
      await window.api.saveSet(active);

      const modifiedFormatted = new Date(record.modifiedAt).toLocaleString();
      this.detailModifiedAt.textContent = modifiedFormatted;
      if (this.isFullReviewOpen) {
        this.reviewModifiedAt.textContent = `Modified: ${modifiedFormatted}`;
      }

      // Update title in records list without full re-render
      const activeItem = this.recordsList.querySelector(`.record-item[data-record-id="${record.id}"] .record-item-title`);
      if (activeItem) {
        activeItem.textContent = record.title || 'Untitled Record';
      }
    }, 250);
  },

  async deleteSelectedRecord() {
    const active = this.getActiveSet();
    const record = this.getSelectedRecord();
    if (!active || !record) return;

    if (confirm(`Are you sure you want to delete "${record.title || 'this record'}"?`)) {
      if (record.imageFileName) {
        await window.api.deleteImage(active.folderName, record.imageFileName);
      }

      active.records = active.records.filter(r => r.id !== record.id);
      active.modifiedAt = new Date().toISOString();
      await window.api.saveSet(active);

      this.selectedRecordId = active.records.length > 0 ? active.records[0].id : null;
      if (this.isFullReviewOpen) {
        if (active.records.length === 0) {
          this.exitFullReview();
        } else {
          this.fullReviewIndex = Math.min(this.fullReviewIndex, active.records.length - 1);
          this.renderFullReview();
        }
      }
      this.renderAll();
    }
  },

  // Live Image handling in Detail View & Full Review
  async handlePasteImage(isReviewMode = false) {
    const active = this.getActiveSet();
    const record = this.getSelectedRecord();
    if (!active || !record) return;

    const clip = await window.api.readClipboardImage();
    if (clip && clip.dataUrl) {
      if (record.imageFileName) {
        await window.api.deleteImage(active.folderName, record.imageFileName);
      }
      const savedFileName = await window.api.saveImage(
        active.folderName,
        clip.buffer,
        clip.extension || 'png'
      );
      record.imageFileName = savedFileName;
      this.imageCache.set(`${active.folderName}/${savedFileName}`, clip.dataUrl);
      this.triggerAutoSave();
      this.renderDetailPane();
      this.renderRecordsList();
      if (isReviewMode || this.isFullReviewOpen) {
        this.renderFullReview();
      }
    } else {
      alert('No image found on clipboard. Copy a screenshot or image first!');
    }
  },

  async handleBrowseImage(isReviewMode = false) {
    const active = this.getActiveSet();
    const record = this.getSelectedRecord();
    if (!active || !record) return;

    const result = await window.api.openImageFileDialog();
    if (result && result.dataUrl) {
      if (record.imageFileName) {
        await window.api.deleteImage(active.folderName, record.imageFileName);
      }
      const savedFileName = await window.api.saveImage(
        active.folderName,
        result.buffer,
        result.extension || 'png'
      );
      record.imageFileName = savedFileName;
      this.imageCache.set(`${active.folderName}/${savedFileName}`, result.dataUrl);
      this.triggerAutoSave();
      this.renderDetailPane();
      this.renderRecordsList();
      if (isReviewMode || this.isFullReviewOpen) {
        this.renderFullReview();
      }
    }
  },

  async handleRemoveImage(isReviewMode = false) {
    const active = this.getActiveSet();
    const record = this.getSelectedRecord();
    if (!active || !record || !record.imageFileName) return;

    await window.api.deleteImage(active.folderName, record.imageFileName);
    record.imageFileName = null;
    this.triggerAutoSave();
    this.renderDetailPane();
    this.renderRecordsList();
    if (isReviewMode || this.isFullReviewOpen) {
      this.renderFullReview();
    }
  },
});
