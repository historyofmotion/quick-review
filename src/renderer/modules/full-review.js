// Quick Review - Full Review screen: start/exit, rendering, and card navigation.
// Methods are mixed into App.prototype; `this` is the App instance.

Object.assign(App.prototype, {
  // MARK: - Full Review Screen (With Top Arrows, Live Inline Editing, and Image Adding)

  startFullReview(startingRecordId = null) {
    const records = this.getFilteredRecords();
    if (records.length === 0) return;

    if (startingRecordId) {
      const idx = records.findIndex(r => r.id === startingRecordId);
      this.fullReviewIndex = idx !== -1 ? idx : 0;
    } else {
      const curId = this.selectedRecordId;
      const idx = records.findIndex(r => r.id === curId);
      this.fullReviewIndex = idx !== -1 ? idx : 0;
    }

    this.isFullReviewOpen = true;
    this.fullReviewScreen.classList.remove('hidden');
    this.renderFullReview();
  },

  exitFullReview() {
    this.isFullReviewOpen = false;
    this.fullReviewScreen.classList.add('hidden');
    this.renderRecordsList();
    this.renderDetailPane();
  },

  async renderFullReview() {
    const records = this.getFilteredRecords();
    const active = this.getActiveSet();
    if (!active || records.length === 0 || this.fullReviewIndex >= records.length) {
      this.exitFullReview();
      return;
    }

    const record = records[this.fullReviewIndex];
    this.selectedRecordId = record.id;

    // Header info & top arrows
    this.reviewSetName.textContent = active.name;
    this.reviewCounter.textContent = `Record ${this.fullReviewIndex + 1} of ${records.length}`;
    this.btnTopPrev.disabled = this.fullReviewIndex <= 0;
    this.btnTopNext.textContent = (this.fullReviewIndex === records.length - 1) ? 'Done ✓' : 'Next →';

    // Progress Bar
    const progressPct = ((this.fullReviewIndex + 1) / records.length) * 100;
    this.reviewProgressBar.style.width = `${progressPct}%`;

    // 1. Live Editable Title & Subtle Short ID in Full Review
    this.reviewInputTitle.value = record.title || '';
    if (record.shortId) {
      this.reviewShortId.textContent = `#${record.shortId}`;
      this.reviewShortId.classList.remove('hidden');
      this.reviewShortId.onclick = () => this.copyShortId(record.shortId, this.reviewShortId);
    } else {
      this.reviewShortId.classList.add('hidden');
    }

    // 2. Live Editable Description (Swapped above Image)
    this.reviewTextareaDesc.value = record.description || '';

    // 3. Image in Full View (Where photos are added/pasted/removed)
    if (record.imageFileName) {
      this.reviewImageEmpty.classList.add('hidden');
      this.reviewImageWrapper.classList.remove('hidden');
      this.btnReviewRemoveImage.classList.remove('hidden');
      this.btnReviewZoom.classList.remove('hidden');

      const cacheKey = `${active.folderName}/${record.imageFileName}`;
      let dataUrl = this.imageCache.get(cacheKey);

      if (!dataUrl) {
        dataUrl = await window.api.getImageDataUrl(active.folderName, record.imageFileName);
        if (dataUrl) this.imageCache.set(cacheKey, dataUrl);
      }

      if (dataUrl) {
        this.reviewImage.src = dataUrl;
        this.reviewImageWrapper.onclick = () => this.openImageZoom(dataUrl);
        this.btnReviewZoom.onclick = () => this.openImageZoom(dataUrl);
      } else {
        this.reviewImageEmpty.classList.remove('hidden');
        this.reviewImageWrapper.classList.add('hidden');
        this.btnReviewRemoveImage.classList.add('hidden');
        this.btnReviewZoom.classList.add('hidden');
      }
    } else {
      this.reviewImageEmpty.classList.remove('hidden');
      this.reviewImageWrapper.classList.add('hidden');
      this.btnReviewRemoveImage.classList.add('hidden');
      this.btnReviewZoom.classList.add('hidden');
      this.reviewImage.src = '';
    }

    // 4. Tags in Full Review (Lower)
    this.renderFullReviewTags(record);

    // 5. Timestamps at Bottom of Full Review
    this.reviewCreatedAt.textContent = `Created: ${new Date(record.createdAt).toLocaleString()}`;
    this.reviewModifiedAt.textContent = `Modified: ${new Date(record.modifiedAt).toLocaleString()}`;
  },

  renderFullReviewTags(record) {
    this.reviewTagsChips.innerHTML = '';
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
        this.renderFullReviewTags(record);
        this.triggerAutoSave();
        this.renderTagFilterBar();
        this.renderRecordsList();
      });
      this.reviewTagsChips.appendChild(chip);
    });
  },

  nextReviewCard() {
    const records = this.getFilteredRecords();
    if (this.fullReviewIndex < records.length - 1) {
      this.fullReviewIndex += 1;
      this.renderFullReview();
    } else {
      this.exitFullReview();
    }
  },

  prevReviewCard() {
    if (this.fullReviewIndex > 0) {
      this.fullReviewIndex -= 1;
      this.renderFullReview();
    }
  },
});
