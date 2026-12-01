// Quick Review - Set management: new/rename/delete/export set modals and actions.
// Methods are mixed into App.prototype; `this` is the App instance.

Object.assign(App.prototype, {
  // MARK: - Set Management

  openNewSetModal() {
    this.inputNewSetName.value = '';
    this.modalNewSet.classList.remove('hidden');
    this.menuSetActions.classList.add('hidden');
    setTimeout(() => this.inputNewSetName.focus(), 50);
  },

  closeNewSetModal() {
    this.modalNewSet.classList.add('hidden');
  },

  async createNewSet() {
    const name = this.inputNewSetName.value.trim();
    if (!name) return;

    const now = new Date().toISOString();
    const folderName = name.replace(/[\\/:*?"<>|]/g, '_').trim() || `Set_${Date.now()}`;
    const newSet = {
      id: `set-${Date.now()}`,
      name: name,
      folderName: folderName,
      createdAt: now,
      modifiedAt: now,
      records: []
    };

    await window.api.saveSet(newSet);
    this.sets.push(newSet);
    this.activeSetId = newSet.id;
    this.selectedRecordId = null;
    this.closeNewSetModal();
    this.saveSettings();
    this.renderAll();
  },

  openRenameSetModal() {
    const active = this.getActiveSet();
    if (!active) return;
    this.inputRenameSetName.value = active.name;
    this.modalRenameSet.classList.remove('hidden');
    this.menuSetActions.classList.add('hidden');
    setTimeout(() => this.inputRenameSetName.focus(), 50);
  },

  closeRenameSetModal() {
    this.modalRenameSet.classList.add('hidden');
  },

  async renameSet() {
    const newName = this.inputRenameSetName.value.trim();
    const active = this.getActiveSet();
    if (!newName || !active) return;

    const updated = await window.api.renameSet(active, newName);
    const idx = this.sets.findIndex(s => s.id === active.id);
    if (idx !== -1) {
      this.sets[idx] = updated;
    }

    this.closeRenameSetModal();
    this.renderAll();
  },

  async deleteActiveSet() {
    const active = this.getActiveSet();
    if (!active) return;
    this.menuSetActions.classList.add('hidden');

    if (this.sets.length <= 1) {
      alert('You must have at least one review set.');
      return;
    }

    if (confirm(`Delete "${active.name}" and all its ${active.records.length} records permanently?`)) {
      await window.api.deleteSet(active);
      this.sets = this.sets.filter(s => s.id !== active.id);
      this.activeSetId = this.sets[0].id;
      this.selectedRecordId = this.sets[0].records.length > 0 ? this.sets[0].records[0].id : null;
      this.saveSettings();
      this.renderAll();
    }
  },

  async exportActiveSet() {
    const active = this.getActiveSet();
    if (!active) return;
    this.menuSetActions.classList.add('hidden');
    const result = await window.api.exportSetDialog(active);
    if (result && result.success) {
      alert(`Exported "${active.name}" successfully to:\n${result.path}`);
    }
  },
});
