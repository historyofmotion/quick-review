// Quick Review - Records list pane: filtering/sorting, set switcher, list rendering and selection.
// Methods are mixed into App.prototype; `this` is the App instance.

Object.assign(App.prototype, {
  getFilteredRecords() {
    const active = this.getActiveSet();
    if (!active) return [];

    let records = [...active.records];

    // Tag filter (case-insensitive)
    if (this.selectedTag) {
      const normSelected = this.selectedTag.trim().toLowerCase();
      records = records.filter(r => (r.tags || []).some(t => t.trim().toLowerCase() === normSelected));
    }

    // Search query filter (matches title, description, tags, or short ID)
    const query = this.searchQuery.trim().toLowerCase().replace(/^#/, '');
    if (query) {
      records = records.filter(r => {
        const titleMatch = (r.title || '').toLowerCase().includes(query);
        const descMatch = (r.description || '').toLowerCase().includes(query);
        const tagMatch = (r.tags || []).some(t => t.toLowerCase().includes(query));
        const idMatch = (r.shortId || '').toLowerCase().includes(query);
        return titleMatch || descMatch || tagMatch || idMatch;
      });
    }

    // Sort
    switch (this.sortOption) {
      case 'entryOrder':
        return records.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      case 'tag':
        return records.sort((a, b) => {
          const tagA = (a.tags && a.tags.length > 0) ? a.tags[0].trim().toLowerCase() : null;
          const tagB = (b.tags && b.tags.length > 0) ? b.tags[0].trim().toLowerCase() : null;

          // Records with tags come before untagged records
          if (tagA !== null && tagB === null) return -1;
          if (tagA === null && tagB !== null) return 1;

          // If both have tags, compare alphabetically
          if (tagA !== null && tagB !== null) {
            const cmp = tagA.localeCompare(tagB);
            if (cmp !== 0) return cmp;
          }

          // Secondary sort: by shortId (or id)
          const idA = (a.shortId || a.id || '').toLowerCase();
          const idB = (b.shortId || b.id || '').toLowerCase();
          return idA.localeCompare(idB);
        });
      case 'dateCreatedDesc':
        return records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      case 'dateCreatedAsc':
        return records.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      case 'dateModifiedDesc':
        return records.sort((a, b) => new Date(b.modifiedAt) - new Date(a.modifiedAt));
      case 'titleAsc':
        return records.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
      case 'titleDesc':
        return records.sort((a, b) => (b.title || '').localeCompare(a.title || ''));
      default:
        return records;
    }
  },

  renderSetSwitcher() {
    this.selectActiveSet.innerHTML = '';
    this.sets.forEach(set => {
      const opt = document.createElement('option');
      opt.value = set.id;
      opt.textContent = `📁 ${set.name} (${set.records.length})`;
      if (set.id === this.activeSetId) {
        opt.selected = true;
      }
      this.selectActiveSet.appendChild(opt);
    });
  },

  getSortPrefix(record) {
    switch (this.sortOption) {
      case 'tag': {
        if (record.tags && record.tags.length > 0) {
          return `[${String(record.tags[0]).trim().toLowerCase()}]`;
        }
        return '[—]';
      }
      case 'dateCreatedDesc':
      case 'dateCreatedAsc': {
        const d = new Date(record.createdAt);
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      }
      case 'dateModifiedDesc': {
        const d = new Date(record.modifiedAt);
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      }
      case 'entryOrder':
      case 'titleAsc':
      case 'titleDesc':
      default:
        return record.shortId ? `#${record.shortId}` : '';
    }
  },

  // Data Dense List: Title Only with Dynamic Sort Prefix and Image Icon
  renderRecordsList() {
    const records = this.getFilteredRecords();
    this.recordsList.innerHTML = '';
    this.recordsCountBadge.textContent = `${records.length} ${records.length === 1 ? 'item' : 'items'}`;

    if (records.length === 0) {
      this.recordsEmpty.classList.remove('hidden');
      this.recordsList.classList.add('hidden');
    } else {
      this.recordsEmpty.classList.add('hidden');
      this.recordsList.classList.remove('hidden');

      // If current selection is not in filtered list, select first
      if (!records.some(r => r.id === this.selectedRecordId)) {
        this.selectedRecordId = records[0].id;
      }

      records.forEach((record, index) => {
        const li = document.createElement('li');
        li.className = `record-item ${record.id === this.selectedRecordId ? 'active' : ''}`;
        li.dataset.recordId = record.id;
        li.dataset.index = index;

        const prefixText = this.getSortPrefix(record);
        const prefixHtml = prefixText ? `<span class="record-prefix-badge">${this.escapeHtml(prefixText)}</span>` : '';
        const hasImageHtml = record.imageFileName ? `<span class="record-has-img" title="Has image attachment">🖼️</span>` : '';

        li.innerHTML = `
          ${prefixHtml}
          <span class="record-item-title">${this.escapeHtml(record.title || 'Untitled Record')}</span>
          ${hasImageHtml}
        `;

        li.addEventListener('click', () => {
          this.selectRecord(record.id);
        });

        li.addEventListener('dblclick', () => {
          this.startFullReview(record.id);
        });

        this.recordsList.appendChild(li);
      });

      // Scroll active item into view
      const activeEl = this.recordsList.querySelector('.record-item.active');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  },

  selectRecord(recordId) {
    if (this.selectedRecordId !== recordId) {
      this.selectedRecordId = recordId;
      this.renderRecordsList();
      this.renderDetailPane();
    }
  },
});
