// Quick Review - Event binding and global keyboard shortcuts.
// Methods are mixed into App.prototype; `this` is the App instance.

Object.assign(App.prototype, {
  // MARK: - Event Binding

  bindEvents() {
    // Set switcher dropdown change
    this.selectActiveSet.addEventListener('change', (e) => {
      this.activeSetId = e.target.value;
      this.selectedTag = null;
      this.searchQuery = '';
      this.inputSearch.value = '';
      const active = this.getActiveSet();
      this.selectedRecordId = active && active.records.length > 0 ? active.records[0].id : null;

      // Update lastUsedTags to active set's most recently tagged record if available
      if (active && Array.isArray(active.records)) {
        const sorted = [...active.records].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        const lastWithTags = sorted.find(r => Array.isArray(r.tags) && r.tags.length > 0);
        if (lastWithTags) {
          this.lastUsedTags = lastWithTags.tags.map(t => String(t).trim().toLowerCase());
        }
      }

      this.saveSettings();
      this.renderAll();
    });

    // Set menu button toggle
    this.btnSetMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      this.menuSetActions.classList.toggle('hidden');
    });

    window.addEventListener('click', () => {
      this.menuSetActions.classList.add('hidden');
    });

    this.menuActionNewSet.addEventListener('click', () => this.openNewSetModal());
    this.menuActionRenameSet.addEventListener('click', () => this.openRenameSetModal());
    this.menuActionExportSet.addEventListener('click', () => this.exportActiveSet());
    this.menuActionRevealFinder.addEventListener('click', () => {
      const active = this.getActiveSet();
      if (active) window.api.revealSetInFinder(active.folderName);
    });
    this.menuActionDeleteSet.addEventListener('click', () => this.deleteActiveSet());

    // Native macOS Menu Triggers
    window.api.onMenuTrigger((action) => {
      switch (action) {
        case 'new-record':
          this.openQuickAddModal();
          break;
        case 'new-set':
          this.openNewSetModal();
          break;
        case 'export-set':
          this.exportActiveSet();
          break;
        case 'reveal-finder':
          const active = this.getActiveSet();
          if (active) window.api.revealSetInFinder(active.folderName);
          else window.api.revealRootInFinder();
          break;
        case 'full-review':
          this.startFullReview();
          break;
        case 'edit-record':
          if (this.isFullReviewOpen) {
            this.reviewInputTitle.focus();
          } else {
            this.detailInputTitle.focus();
          }
          break;
        case 'delete-record':
          this.deleteSelectedRecord();
          break;
        case 'find-record':
          this.inputSearch.focus();
          break;
      }
    });

    // Top action buttons
    this.btnGlobalQuickAdd.addEventListener('click', () => this.openQuickAddModal());
    this.btnStartFullReview.addEventListener('click', () => this.startFullReview());
    this.btnEmptyAdd.addEventListener('click', () => this.openQuickAddModal());

    // Live Inline Detail Inputs
    this.detailInputTitle.addEventListener('input', (e) => {
      const record = this.getSelectedRecord();
      if (record) {
        record.title = e.target.value;
        this.triggerAutoSave();
      }
    });

    this.detailTextareaDesc.addEventListener('input', (e) => {
      const record = this.getSelectedRecord();
      if (record) {
        record.description = e.target.value;
        this.triggerAutoSave();
      }
    });

    this.btnDetailPasteImage.addEventListener('click', () => this.handlePasteImage(false));
    this.btnDetailBrowseImage.addEventListener('click', () => this.handleBrowseImage(false));
    this.btnDetailRemoveImage.addEventListener('click', () => this.handleRemoveImage(false));
    this.btnDeleteRecord.addEventListener('click', () => this.deleteSelectedRecord());

    // Live Inline Full Review Inputs & Controls
    this.btnTopPrev.addEventListener('click', () => this.prevReviewCard());
    this.btnTopNext.addEventListener('click', () => this.nextReviewCard());
    this.btnExitReview.addEventListener('click', () => this.exitFullReview());
    this.btnReviewDelete.addEventListener('click', () => this.deleteSelectedRecord());

    this.reviewInputTitle.addEventListener('input', (e) => {
      const record = this.getSelectedRecord();
      if (record) {
        record.title = e.target.value;
        this.triggerAutoSave();
      }
    });

    this.reviewTextareaDesc.addEventListener('input', (e) => {
      const record = this.getSelectedRecord();
      if (record) {
        record.description = e.target.value;
        this.triggerAutoSave();
      }
    });

    this.btnReviewPasteImage.addEventListener('click', () => this.handlePasteImage(true));
    this.btnReviewBrowseImage.addEventListener('click', () => this.handleBrowseImage(true));
    this.btnReviewRemoveImage.addEventListener('click', () => this.handleRemoveImage(true));

    // Drag & Drop for Detail & Full Review image dropzones
    [this.detailImageDropzone, this.reviewImageDropzone].forEach(zone => {
      zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        zone.classList.add('drag-active');
      });

      zone.addEventListener('dragleave', () => {
        zone.classList.remove('drag-active');
      });

      zone.addEventListener('drop', async (e) => {
        e.preventDefault();
        zone.classList.remove('drag-active');
        const active = this.getActiveSet();
        const record = this.getSelectedRecord();
        if (!active || !record) return;

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          const file = e.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            const fileReader = new FileReader();
            fileReader.onload = async () => {
              const bufferArray = Array.from(new Uint8Array(fileReader.result));
              const ext = file.name.split('.').pop() || 'png';
              if (record.imageFileName) {
                await window.api.deleteImage(active.folderName, record.imageFileName);
              }
              const savedFileName = await window.api.saveImage(active.folderName, bufferArray, ext);
              record.imageFileName = savedFileName;
              this.imageCache.delete(`${active.folderName}/${savedFileName}`);
              this.triggerAutoSave();
              this.renderDetailPane();
              this.renderRecordsList();
              if (this.isFullReviewOpen) {
                this.renderFullReview();
              }
            };
            fileReader.readAsArrayBuffer(file);
          }
        }
      });
    });

    // Search and Sort
    this.inputSearch.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      if (this.searchQuery) {
        this.btnClearSearch.classList.remove('hidden');
      } else {
        this.btnClearSearch.classList.add('hidden');
      }
      this.renderRecordsList();
      this.renderDetailPane();
    });

    this.btnClearSearch.addEventListener('click', () => {
      this.inputSearch.value = '';
      this.searchQuery = '';
      this.btnClearSearch.classList.add('hidden');
      this.renderRecordsList();
      this.renderDetailPane();
    });

    this.selectSort.addEventListener('change', (e) => {
      this.sortOption = e.target.value;
      this.saveSettings();
      this.renderRecordsList();
    });

    // Tag Flyout Modal Events
    this.btnCloseTagFlyout.addEventListener('click', () => this.closeTagFlyout());
    this.tagFlyoutBackdrop.addEventListener('click', () => this.closeTagFlyout());

    this.inputTagFlyoutSearch.addEventListener('input', (e) => {
      const val = e.target.value;
      if (val) {
        this.btnClearTagFlyoutSearch.classList.remove('hidden');
      } else {
        this.btnClearTagFlyoutSearch.classList.add('hidden');
      }
      this.renderTagFlyoutList(val);
    });

    this.btnClearTagFlyoutSearch.addEventListener('click', () => {
      this.inputTagFlyoutSearch.value = '';
      this.btnClearTagFlyoutSearch.classList.add('hidden');
      this.renderTagFlyoutList('');
      this.inputTagFlyoutSearch.focus();
    });

    this.inputTagFlyoutSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeTagFlyout();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const firstItem = this.tagFlyoutList.querySelector('.flyout-tag-item');
        if (firstItem) {
          firstItem.click();
        }
      }
    });

    // Quick Add Modal Events
    this.btnCloseRecordModal.addEventListener('click', () => this.closeRecordModal());
    this.btnCancelRecord.addEventListener('click', () => this.closeRecordModal());

    this.formRecord.addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveRecordFromModal(false);
    });

    this.btnSaveAndAddNext.addEventListener('click', () => {
      this.saveRecordFromModal(true);
    });

    this.btnPasteImage.addEventListener('click', () => this.handleModalPasteImageAction());
    this.btnBrowseImage.addEventListener('click', () => this.handleModalBrowseImageAction());
    this.btnChangeImage.addEventListener('click', () => this.handleModalBrowseImageAction());
    this.btnRemoveImage.addEventListener('click', () => {
      this.modalImage.dataUrl = null;
      this.modalImage.buffer = null;
      this.modalImage.removeExisting = true;
      this.renderDropzone();
    });

    // Set Modals
    this.btnCloseNewSetModal.addEventListener('click', () => this.closeNewSetModal());
    this.btnCancelNewSet.addEventListener('click', () => this.closeNewSetModal());
    this.formNewSet.addEventListener('submit', (e) => {
      e.preventDefault();
      this.createNewSet();
    });

    this.btnCloseRenameSetModal.addEventListener('click', () => this.closeRenameSetModal());
    this.btnCancelRenameSet.addEventListener('click', () => this.closeRenameSetModal());
    this.formRenameSet.addEventListener('submit', (e) => {
      e.preventDefault();
      this.renameSet();
    });

    // Lightbox
    this.btnCloseZoom.addEventListener('click', () => this.closeImageZoom());
    this.modalImageZoom.addEventListener('click', (e) => {
      if (e.target === this.modalImageZoom) this.closeImageZoom();
    });

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      this.handleGlobalKeydown(e);
    });

    // Global Paste Listener
    window.addEventListener('paste', async (e) => {
      if (!this.modalRecord.classList.contains('hidden')) {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          this.handleModalPasteImageAction();
        }
      } else if (this.isFullReviewOpen) {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          this.handlePasteImage(true);
        }
      } else if (this.modalNewSet.classList.contains('hidden')) {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          this.handlePasteImage(false);
        }
      }
    });
  },

  // Keyboard navigation & shortcuts
  handleGlobalKeydown(e) {
    const isCmd = e.metaKey || e.ctrlKey;
    const activeEl = document.activeElement;
    const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');

    // 1. Lightbox Zoom: Esc or Space or Z to close
    if (!this.modalImageZoom.classList.contains('hidden')) {
      if (e.key === 'Escape' || e.key === ' ' || e.key.toLowerCase() === 'z') {
        e.preventDefault();
        this.closeImageZoom();
        return;
      }
    }

    // Tag Flyout Modal: Esc to close
    if (this.tagFlyoutModal && !this.tagFlyoutModal.classList.contains('hidden')) {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeTagFlyout();
        return;
      }
    }

    // 2. Full Review Mode Navigation
    if (this.isFullReviewOpen) {
      if (!isTyping) {
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key.toLowerCase() === 'j') {
          e.preventDefault();
          this.nextReviewCard();
          return;
        }
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'k') {
          e.preventDefault();
          this.prevReviewCard();
          return;
        }
        if (e.key.toLowerCase() === 'z') {
          e.preventDefault();
          const records = this.getFilteredRecords();
          if (this.fullReviewIndex < records.length && records[this.fullReviewIndex].imageFileName) {
            const active = this.getActiveSet();
            const cacheKey = `${active.folderName}/${records[this.fullReviewIndex].imageFileName}`;
            const url = this.imageCache.get(cacheKey);
            if (url) this.openImageZoom(url);
          }
          return;
        }
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        this.exitFullReview();
        return;
      }
    }

    // 3. Quick Add Modal Shortcuts
    if (!this.modalRecord.classList.contains('hidden')) {
      if (e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        this.saveRecordFromModal(true);
        return;
      }
      if (isCmd && e.key === 'Enter') {
        e.preventDefault();
        this.saveRecordFromModal(false);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeRecordModal();
        return;
      }
    }

    // 4. Set Modals Escape
    if (e.key === 'Escape') {
      if (!this.modalNewSet.classList.contains('hidden')) {
        this.closeNewSetModal();
        return;
      }
      if (!this.modalRenameSet.classList.contains('hidden')) {
        this.closeRenameSetModal();
        return;
      }
    }

    // 5. Main View Shortcuts (when not inside inputs)
    if (!isTyping) {
      const records = this.getFilteredRecords();
      const curIndex = records.findIndex(r => r.id === this.selectedRecordId);

      // Navigate List with Up / Down Arrow
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (records.length > 0) {
          const nextIdx = curIndex < records.length - 1 ? curIndex + 1 : 0;
          this.selectRecord(records[nextIdx].id);
        }
        return;
      }

      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (records.length > 0) {
          const prevIdx = curIndex > 0 ? curIndex - 1 : records.length - 1;
          this.selectRecord(records[prevIdx].id);
        }
        return;
      }

      // Zoom Picture in listing view (Space or Z)
      if (e.key === ' ' || e.key.toLowerCase() === 'z') {
        const record = this.getSelectedRecord();
        const active = this.getActiveSet();
        if (record && record.imageFileName && active) {
          e.preventDefault();
          const cacheKey = `${active.folderName}/${record.imageFileName}`;
          const dataUrl = this.imageCache.get(cacheKey) || this.detailImagePreview.src;
          if (dataUrl) this.openImageZoom(dataUrl);
        }
        return;
      }

      // Enter or Cmd+E to jump directly into editing title
      if (e.key === 'Enter' || (isCmd && e.key.toLowerCase() === 'e')) {
        e.preventDefault();
        this.detailInputTitle.focus();
        this.detailInputTitle.select();
        return;
      }

      // Delete key in list
      if (isCmd && (e.key === 'Backspace' || e.key === 'Delete')) {
        e.preventDefault();
        this.deleteSelectedRecord();
        return;
      }
    }
  },
});
