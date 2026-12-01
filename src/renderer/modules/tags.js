// Quick Review - Tags: filter bar, overflow flyout, and tag autocomplete inputs.
// Methods are mixed into App.prototype; `this` is the App instance.

Object.assign(App.prototype, {
  getAllTagsInActiveSet() {
    const active = this.getActiveSet();
    if (!active) return [];
    const tagSet = new Set();
    active.records.forEach(r => {
      (r.tags || []).forEach(t => {
        if (t !== undefined && t !== null) {
          const lower = String(t).trim().toLowerCase();
          if (lower) tagSet.add(lower);
        }
      });
    });
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  },

  // 2-Row Tag Filter Bar with Overflow Flyout Modal
  renderTagFilterBar() {
    const tags = this.getAllTagsInActiveSet();
    if (tags.length === 0) {
      this.tagFilterBar.classList.add('hidden');
      this.tagFilterBar.innerHTML = '';
      return;
    }

    this.tagFilterBar.classList.remove('hidden');
    this.tagFilterBar.innerHTML = '';

    const normSelected = this.selectedTag ? this.selectedTag.trim().toLowerCase() : null;

    // 1. 'All' pill
    const allPill = document.createElement('div');
    allPill.className = `tag-pill ${normSelected === null ? 'active' : ''}`;
    allPill.textContent = 'All';
    allPill.addEventListener('click', () => {
      this.selectedTag = null;
      this.renderTagFilterBar();
      this.renderRecordsList();
      this.renderDetailPane();
    });
    this.tagFilterBar.appendChild(allPill);

    // 2. Tag pills for all tags
    const tagPillElements = [];
    tags.forEach(tag => {
      const pill = document.createElement('div');
      pill.className = `tag-pill ${normSelected === tag ? 'active' : ''}`;
      pill.dataset.tag = tag;
      pill.textContent = tag;
      pill.addEventListener('click', () => {
        this.selectedTag = (normSelected === tag) ? null : tag;
        this.renderTagFilterBar();
        this.renderRecordsList();
        this.renderDetailPane();
      });
      this.tagFilterBar.appendChild(pill);
      tagPillElements.push({ tag, pill });
    });

    // 3. Layout measurement: check if pills spill past 2 rows
    const allChildren = Array.from(this.tagFilterBar.children);
    if (allChildren.length <= 1) return;

    const row1Top = allChildren[0].offsetTop;
    let row2Top = null;
    for (let i = 1; i < allChildren.length; i++) {
      if (allChildren[i].offsetTop > row1Top) {
        row2Top = allChildren[i].offsetTop;
        break;
      }
    }

    // If all pills fit in 1 row, done
    if (row2Top === null) return;

    // Check if any pills spill into row 3+
    const hasRow3 = allChildren.some(el => el.offsetTop > row2Top);
    if (!hasRow3) return; // All pills fit neatly in 2 rows

    // Add "+N more ▾" pill to row 2 and hide overflowing pills
    const moreBtn = document.createElement('div');
    moreBtn.className = 'tag-pill tag-pill-more';
    moreBtn.title = 'Show all tags';
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openTagFlyout();
    });
    this.tagFilterBar.appendChild(moreBtn);

    const hiddenTags = [];
    // Hide pills that spill past row 2
    for (let i = tagPillElements.length - 1; i >= 0; i--) {
      const item = tagPillElements[i];
      if (item.pill.offsetTop > row2Top) {
        item.pill.style.display = 'none';
        hiddenTags.unshift(item.tag);
      }
    }

    // If moreBtn wrapped to row 3, hide pills on row 2 right-to-left until moreBtn fits on row 2
    for (let i = tagPillElements.length - 1; i >= 0; i--) {
      if (moreBtn.offsetTop <= row2Top) {
        break;
      }
      const item = tagPillElements[i];
      if (item.pill.style.display !== 'none') {
        item.pill.style.display = 'none';
        hiddenTags.unshift(item.tag);
      }
    }

    const hiddenCount = hiddenTags.length;
    const isSelectedHidden = normSelected && hiddenTags.includes(normSelected);

    if (isSelectedHidden) {
      moreBtn.classList.add('active');
      moreBtn.innerHTML = `+${hiddenCount} more <span style="font-size:9px; opacity:0.85;">(${this.escapeHtml(normSelected)})</span> ▾`;
    } else {
      moreBtn.textContent = `+${hiddenCount} more ▾`;
    }
  },

  openTagFlyout() {
    this.tagFlyoutModal.classList.remove('hidden');
    this.inputTagFlyoutSearch.value = '';
    this.btnClearTagFlyoutSearch.classList.add('hidden');
    this.renderTagFlyoutList('');
    setTimeout(() => this.inputTagFlyoutSearch.focus(), 50);
  },

  closeTagFlyout() {
    this.tagFlyoutModal.classList.add('hidden');
  },

  renderTagFlyoutList(filterText = '') {
    const active = this.getActiveSet();
    if (!active) return;

    const allTags = this.getAllTagsInActiveSet();
    const query = filterText.trim().toLowerCase();
    const normSelected = this.selectedTag ? this.selectedTag.trim().toLowerCase() : null;

    const tagCounts = new Map();
    active.records.forEach(r => {
      (r.tags || []).forEach(t => {
        const lower = String(t).trim().toLowerCase();
        tagCounts.set(lower, (tagCounts.get(lower) || 0) + 1);
      });
    });

    this.tagFlyoutCount.textContent = `${allTags.length} ${allTags.length === 1 ? 'tag' : 'tags'}`;
    this.tagFlyoutList.innerHTML = '';

    // 'All' Option
    if (!query || 'all'.includes(query)) {
      const allItem = document.createElement('div');
      allItem.className = `flyout-tag-item ${normSelected === null ? 'active' : ''}`;
      allItem.innerHTML = `
        <div class="flyout-tag-item-left">
          <span class="flyout-tag-icon">📋</span>
          <span class="flyout-tag-name">All</span>
          <span class="flyout-tag-count">(${active.records.length})</span>
        </div>
        ${normSelected === null ? '<span class="flyout-tag-check">✓</span>' : ''}
      `;
      allItem.addEventListener('click', () => {
        this.selectedTag = null;
        this.closeTagFlyout();
        this.renderTagFilterBar();
        this.renderRecordsList();
        this.renderDetailPane();
      });
      this.tagFlyoutList.appendChild(allItem);
    }

    const matched = allTags.filter(t => !query || t.includes(query));

    if (matched.length === 0 && query) {
      const empty = document.createElement('div');
      empty.className = 'flyout-empty-state';
      empty.textContent = `No tags matching "${query}"`;
      this.tagFlyoutList.appendChild(empty);
      return;
    }

    matched.forEach(tag => {
      const isSelected = normSelected === tag;
      const count = tagCounts.get(tag) || 0;
      const item = document.createElement('div');
      item.className = `flyout-tag-item ${isSelected ? 'active' : ''}`;
      item.dataset.tag = tag;
      item.innerHTML = `
        <div class="flyout-tag-item-left">
          <span class="flyout-tag-icon">🏷️</span>
          <span class="flyout-tag-name">${this.escapeHtml(tag)}</span>
          <span class="flyout-tag-count">(${count})</span>
        </div>
        ${isSelected ? '<span class="flyout-tag-check">✓</span>' : ''}
      `;
      item.addEventListener('click', () => {
        this.selectedTag = (normSelected === tag) ? null : tag;
        this.closeTagFlyout();
        this.renderTagFilterBar();
        this.renderRecordsList();
        this.renderDetailPane();
      });
      this.tagFlyoutList.appendChild(item);
    });
  },

  // MARK: - Tag Autocomplete

  initTagAutocomplete() {
    // 1. Detail View Tag Input
    this.setupTagAutocomplete({
      input: this.detailInputTag,
      container: this.detailInputTag.closest('.tags-input-container'),
      getExistingTags: () => {
        const record = this.getSelectedRecord();
        return record ? (record.tags || []) : [];
      },
      onAddTag: (tag) => {
        const record = this.getSelectedRecord();
        if (record && tag) {
          const norm = tag.trim().toLowerCase();
          record.tags = record.tags || [];
          if (!record.tags.map(t => t.toLowerCase()).includes(norm)) {
            record.tags.push(norm);
            this.renderDetailTags(record);
            this.triggerAutoSave();
            this.renderTagFilterBar();
            this.renderRecordsList();
            this.lastUsedTags = [...record.tags];
            this.saveSettings();
          }
        }
      }
    });

    // 2. Full Review Tag Input
    this.setupTagAutocomplete({
      input: this.reviewInputTag,
      container: this.reviewInputTag.closest('.tags-input-container'),
      getExistingTags: () => {
        const record = this.getSelectedRecord();
        return record ? (record.tags || []) : [];
      },
      onAddTag: (tag) => {
        const record = this.getSelectedRecord();
        if (record && tag) {
          const norm = tag.trim().toLowerCase();
          record.tags = record.tags || [];
          if (!record.tags.map(t => t.toLowerCase()).includes(norm)) {
            record.tags.push(norm);
            this.renderFullReviewTags(record);
            this.triggerAutoSave();
            this.renderTagFilterBar();
            this.renderRecordsList();
            this.lastUsedTags = [...record.tags];
            this.saveSettings();
          }
        }
      }
    });

    // 3. Quick Add Modal Tag Input
    this.setupTagAutocomplete({
      input: this.recordInputTag,
      container: this.recordInputTag.closest('.tags-input-container'),
      getExistingTags: () => this.modalTags || [],
      onAddTag: (tag) => {
        if (tag) {
          const norm = tag.trim().toLowerCase();
          this.modalTags = this.modalTags || [];
          if (!this.modalTags.map(t => t.toLowerCase()).includes(norm)) {
            this.modalTags.push(norm);
            this.renderModalTags();
          }
        }
      }
    });
  },

  setupTagAutocomplete({ input, container, getExistingTags, onAddTag }) {
    let dropdown = null;
    let highlightedIndex = -1;

    const removeDropdown = () => {
      if (dropdown) {
        dropdown.remove();
        dropdown = null;
        highlightedIndex = -1;
      }
    };

    const updateHighlight = (items) => {
      items.forEach((it, idx) => {
        if (idx === highlightedIndex) {
          it.classList.add('highlighted');
          it.scrollIntoView({ block: 'nearest' });
        } else {
          it.classList.remove('highlighted');
        }
      });
    };

    const showDropdown = () => {
      const existing = (getExistingTags() || []).map(t => String(t).trim().toLowerCase());
      const allTags = this.getAllTagsInActiveSet();
      const rawQuery = input.value.trim().toLowerCase().replace(/,/g, '');

      // Available tags not yet on this record
      const available = allTags.filter(t => !existing.includes(t));
      const matching = rawQuery ? available.filter(t => t.includes(rawQuery)) : available;
      const hasCreateOption = rawQuery && !matching.includes(rawQuery) && !existing.includes(rawQuery);

      if (matching.length === 0 && !hasCreateOption) {
        removeDropdown();
        return;
      }

      if (!dropdown) {
        dropdown = document.createElement('div');
        dropdown.className = 'tags-autocomplete-dropdown';
        container.appendChild(dropdown);
      }

      dropdown.innerHTML = '';
      highlightedIndex = -1;

      // Count occurrences per tag in active set
      const active = this.getActiveSet();
      const tagCounts = new Map();
      if (active) {
        active.records.forEach(r => {
          (r.tags || []).forEach(t => {
            const lower = String(t).trim().toLowerCase();
            tagCounts.set(lower, (tagCounts.get(lower) || 0) + 1);
          });
        });
      }

      matching.forEach((tag) => {
        const item = document.createElement('div');
        item.className = 'tags-autocomplete-item';
        const count = tagCounts.get(tag) || 0;
        item.innerHTML = `
          <span class="tags-autocomplete-tag-name">🏷️ ${this.escapeHtml(tag)}</span>
          <span class="tags-autocomplete-count">${count}</span>
        `;
        item.addEventListener('mousedown', (e) => {
          e.preventDefault();
          onAddTag(tag);
          input.value = '';
          input.focus();
          showDropdown();
        });
        dropdown.appendChild(item);
      });

      if (hasCreateOption) {
        const createItem = document.createElement('div');
        createItem.className = 'tags-autocomplete-item tag-create-item';
        createItem.innerHTML = `
          <span class="tags-autocomplete-tag-name">➕ Add "<strong>${this.escapeHtml(rawQuery)}</strong>"</span>
        `;
        createItem.addEventListener('mousedown', (e) => {
          e.preventDefault();
          onAddTag(rawQuery);
          input.value = '';
          input.focus();
          showDropdown();
        });
        dropdown.appendChild(createItem);
      }
    };

    input.addEventListener('focus', () => showDropdown());
    input.addEventListener('click', () => showDropdown());
    input.addEventListener('input', () => showDropdown());

    input.addEventListener('keydown', (e) => {
      if (!dropdown) {
        if (e.key === 'Enter' || e.key === ',') {
          const val = input.value.trim().toLowerCase().replace(/,/g, '');
          if (val) {
            e.preventDefault();
            onAddTag(val);
            input.value = '';
          }
        }
        return;
      }

      const items = Array.from(dropdown.querySelectorAll('.tags-autocomplete-item'));

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (items.length > 0) {
          highlightedIndex = (highlightedIndex + 1) % items.length;
          updateHighlight(items);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (items.length > 0) {
          highlightedIndex = (highlightedIndex - 1 + items.length) % items.length;
          updateHighlight(items);
        }
      } else if (e.key === 'Enter' || e.key === 'Tab' || e.key === ',') {
        if (highlightedIndex >= 0 && highlightedIndex < items.length) {
          e.preventDefault();
          items[highlightedIndex].dispatchEvent(new MouseEvent('mousedown'));
        } else {
          const val = input.value.trim().toLowerCase().replace(/,/g, '');
          if (val) {
            e.preventDefault();
            onAddTag(val);
            input.value = '';
            removeDropdown();
          }
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        removeDropdown();
      }
    });

    document.addEventListener('click', (e) => {
      if (!container.contains(e.target)) {
        removeDropdown();
      }
    });
  },
});
