// Quick Review - Client Application Logic

// Core: App class, DOM element refs, startup, shared state helpers.
// Feature methods live in ./modules/*.js and are mixed into App.prototype.

class App {
  constructor() {
    this.sets = [];
    this.activeSetId = null;
    this.selectedRecordId = null;
    this.searchQuery = '';
    this.selectedTag = null;
    this.sortOption = 'entryOrder';
    this.lastUsedTags = null;
    
    // Full Review state
    this.isFullReviewOpen = false;
    this.fullReviewIndex = 0;

    // Quick Add modal state
    this.modalTags = [];
    this.modalImage = {
      dataUrl: null,
      buffer: null,
      extension: 'png',
      removeExisting: false
    };

    // Cache of loaded image data URLs: { "folderName/fileName": "data:image..." }
    this.imageCache = new Map();

    // Auto-save debounce timer
    this.saveDebounceTimer = null;

    this.initElements();
    this.bindEvents();
    this.init();
  }

  initElements() {
    // Top Bar
    this.selectActiveSet = document.getElementById('select-active-set');
    this.btnSetMenu = document.getElementById('btn-set-menu');
    this.menuSetActions = document.getElementById('menu-set-actions');
    this.menuActionNewSet = document.getElementById('menu-action-new-set');
    this.menuActionRenameSet = document.getElementById('menu-action-rename-set');
    this.menuActionExportSet = document.getElementById('menu-action-export-set');
    this.menuActionRevealFinder = document.getElementById('menu-action-reveal-finder');
    this.menuActionDeleteSet = document.getElementById('menu-action-delete-set');

    this.inputSearch = document.getElementById('input-search');
    this.btnClearSearch = document.getElementById('btn-clear-search');
    this.btnStartFullReview = document.getElementById('btn-start-full-review');
    this.btnGlobalQuickAdd = document.getElementById('btn-global-quick-add');

    // Records List Pane
    this.recordsPaneContainer = document.getElementById('records-pane-container');
    this.selectSort = document.getElementById('select-sort');
    this.recordsCountBadge = document.getElementById('records-count-badge');
    this.tagFilterBar = document.getElementById('tag-filter-bar');
    this.recordsList = document.getElementById('records-list');
    this.recordsEmpty = document.getElementById('records-empty');
    this.btnEmptyAdd = document.getElementById('btn-empty-add');

    // Tag Flyout Modal
    this.tagFlyoutModal = document.getElementById('tag-flyout-modal');
    this.tagFlyoutBackdrop = document.getElementById('tag-flyout-backdrop');
    this.tagFlyoutCount = document.getElementById('tag-flyout-count');
    this.btnCloseTagFlyout = document.getElementById('btn-close-tag-flyout');
    this.inputTagFlyoutSearch = document.getElementById('input-tag-flyout-search');
    this.btnClearTagFlyoutSearch = document.getElementById('btn-clear-tag-flyout-search');
    this.tagFlyoutList = document.getElementById('tag-flyout-list');

    // Direct Detail / Inline Editor Pane
    this.detailEmpty = document.getElementById('detail-empty');
    this.detailContent = document.getElementById('detail-content');
    this.detailInputTitle = document.getElementById('detail-input-title');
    this.detailShortId = document.getElementById('detail-short-id');
    this.detailTextareaDesc = document.getElementById('detail-textarea-desc');
    this.btnDetailPasteImage = document.getElementById('btn-detail-paste-image');
    this.btnDetailBrowseImage = document.getElementById('btn-detail-browse-image');
    this.btnDetailRemoveImage = document.getElementById('btn-detail-remove-image');
    this.detailImageDropzone = document.getElementById('detail-image-dropzone');
    this.detailImageEmpty = document.getElementById('detail-image-empty');
    this.detailImageWrapper = document.getElementById('detail-image-wrapper');
    this.detailImagePreview = document.getElementById('detail-image-preview');
    this.detailTagsChips = document.getElementById('detail-tags-chips');
    this.detailInputTag = document.getElementById('detail-input-tag');
    this.detailCreatedAt = document.getElementById('detail-created-at');
    this.detailModifiedAt = document.getElementById('detail-modified-at');
    this.btnDeleteRecord = document.getElementById('btn-delete-record');

    // Quick Add Modal
    this.modalRecord = document.getElementById('modal-record');
    this.modalRecordTitle = document.getElementById('modal-record-title');
    this.formRecord = document.getElementById('form-record');
    this.recordInputTitle = document.getElementById('record-input-title');
    this.recordInputDesc = document.getElementById('record-input-desc');
    this.recordInputTag = document.getElementById('record-input-tag');
    this.recordTagsChips = document.getElementById('record-tags-chips');
    this.btnCloseRecordModal = document.getElementById('btn-close-record-modal');
    this.btnCancelRecord = document.getElementById('btn-cancel-record');
    this.btnSaveAndAddNext = document.getElementById('btn-save-and-add-next');
    this.btnSaveRecord = document.getElementById('btn-save-record');

    // Dropzone in Modal
    this.dropzone = document.getElementById('dropzone');
    this.dropzoneEmpty = document.getElementById('dropzone-empty');
    this.dropzonePreview = document.getElementById('dropzone-preview');
    this.dropzoneImg = document.getElementById('dropzone-img');
    this.btnPasteImage = document.getElementById('btn-paste-image');
    this.btnBrowseImage = document.getElementById('btn-browse-image');
    this.btnRemoveImage = document.getElementById('btn-remove-image');
    this.btnChangeImage = document.getElementById('btn-change-image');

    // Set Modals
    this.modalNewSet = document.getElementById('modal-new-set');
    this.formNewSet = document.getElementById('form-new-set');
    this.inputNewSetName = document.getElementById('input-new-set-name');
    this.btnCancelNewSet = document.getElementById('btn-cancel-new-set');
    this.btnCloseNewSetModal = document.getElementById('btn-close-new-set-modal');

    this.modalRenameSet = document.getElementById('modal-rename-set');
    this.formRenameSet = document.getElementById('form-rename-set');
    this.inputRenameSetName = document.getElementById('input-rename-set-name');
    this.btnCancelRenameSet = document.getElementById('btn-cancel-rename-set');
    this.btnCloseRenameSetModal = document.getElementById('btn-close-rename-set-modal');

    // Full Review Screen
    this.fullReviewScreen = document.getElementById('full-review-screen');
    this.btnExitReview = document.getElementById('btn-exit-review');
    this.btnTopPrev = document.getElementById('btn-top-prev');
    this.btnTopNext = document.getElementById('btn-top-next');
    this.reviewSetName = document.getElementById('review-set-name');
    this.reviewCounter = document.getElementById('review-counter');
    this.btnReviewZoom = document.getElementById('btn-review-zoom');
    this.btnReviewDelete = document.getElementById('btn-review-delete');
    this.reviewProgressBar = document.getElementById('review-progress-bar');
    
    // Live Editable Fields in Full Review
    this.reviewInputTitle = document.getElementById('review-input-title');
    this.reviewShortId = document.getElementById('review-short-id');
    this.reviewTextareaDesc = document.getElementById('review-textarea-desc');
    this.btnReviewPasteImage = document.getElementById('btn-review-paste-image');
    this.btnReviewBrowseImage = document.getElementById('btn-review-browse-image');
    this.btnReviewRemoveImage = document.getElementById('btn-review-remove-image');
    this.reviewImageDropzone = document.getElementById('review-image-dropzone');
    this.reviewImageEmpty = document.getElementById('review-image-empty');
    this.reviewImageWrapper = document.getElementById('review-image-wrapper');
    this.reviewImage = document.getElementById('review-image');
    this.reviewTagsChips = document.getElementById('review-tags-chips');
    this.reviewInputTag = document.getElementById('review-input-tag');
    this.reviewCreatedAt = document.getElementById('review-created-at');
    this.reviewModifiedAt = document.getElementById('review-modified-at');

    // Zoom Lightbox
    this.modalImageZoom = document.getElementById('modal-image-zoom');
    this.zoomedImage = document.getElementById('zoomed-image');
    this.btnCloseZoom = document.getElementById('btn-close-zoom');
  }

  async init() {
    this.sets = await window.api.loadAllSets();
    const settings = await window.api.loadSettings();

    if (settings && settings.sortOption) {
      this.sortOption = settings.sortOption;
      this.selectSort.value = this.sortOption;
    }

    if (settings && Array.isArray(settings.lastUsedTags)) {
      this.lastUsedTags = settings.lastUsedTags.map(t => String(t).trim().toLowerCase());
    }

    if (settings && settings.lastSelectedSetId && this.sets.some(s => s.id === settings.lastSelectedSetId)) {
      this.activeSetId = settings.lastSelectedSetId;
    } else if (this.sets.length > 0) {
      this.activeSetId = this.sets[0].id;
    }

    const active = this.getActiveSet();
    if (active && active.records.length > 0) {
      this.selectedRecordId = active.records[0].id;
    }

    // Default to active set's most recently tagged record if lastUsedTags was not in settings
    if ((!this.lastUsedTags || this.lastUsedTags.length === 0) && active && Array.isArray(active.records)) {
      const sorted = [...active.records].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const lastWithTags = sorted.find(r => Array.isArray(r.tags) && r.tags.length > 0);
      if (lastWithTags) {
        this.lastUsedTags = lastWithTags.tags.map(t => String(t).trim().toLowerCase());
      }
    }

    // Resize observer to re-render tag bar when left pane width changes
    if (window.ResizeObserver && this.recordsPaneContainer) {
      let resizeTimeout = null;
      const ro = new ResizeObserver(() => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
          this.renderTagFilterBar();
        }, 100);
      });
      ro.observe(this.recordsPaneContainer);
    }

    this.initTagAutocomplete();
    this.renderAll();
  }

  getLastUsedTags() {
    if (Array.isArray(this.lastUsedTags)) {
      return [...this.lastUsedTags];
    }

    const active = this.getActiveSet();
    if (active && Array.isArray(active.records) && active.records.length > 0) {
      const sorted = [...active.records].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const lastWithTags = sorted.find(r => Array.isArray(r.tags) && r.tags.length > 0);
      if (lastWithTags) {
        return lastWithTags.tags.map(t => String(t).trim().toLowerCase());
      }
    }

    return [];
  }

  getActiveSet() {
    return this.sets.find(s => s.id === this.activeSetId) || null;
  }

  getSelectedRecord() {
    const active = this.getActiveSet();
    return active ? active.records.find(r => r.id === this.selectedRecordId) || null : null;
  }

  generateShortId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // MARK: - Rendering

  renderAll() {
    this.renderSetSwitcher();
    this.renderTagFilterBar();
    this.renderRecordsList();
    this.renderDetailPane();
    if (this.isFullReviewOpen) {
      this.renderFullReview();
    }
  }

  copyShortId(shortId, element) {
    if (!shortId) return;
    navigator.clipboard.writeText(`#${shortId}`).then(() => {
      const originalText = element.textContent;
      element.textContent = 'Copied!';
      setTimeout(() => {
        element.textContent = originalText;
      }, 1200);
    });
  }

  openImageZoom(dataUrl) {
    this.zoomedImage.src = dataUrl;
    this.modalImageZoom.classList.remove('hidden');
  }

  closeImageZoom() {
    this.modalImageZoom.classList.add('hidden');
  }

  saveSettings() {
    window.api.saveSettings({
      lastSelectedSetId: this.activeSetId,
      sortOption: this.sortOption,
      lastUsedTags: this.lastUsedTags || []
    });
  }

  escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
