// src/screens/ProdukScreen.js
import React, { useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Alert, Modal, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { Card, InputField, Button, EmptyState, Divider } from '../components/UIComponents';
import { COLORS, SPACING, FONTS, RADIUS, SHADOWS } from '../utils/constants';
import { formatRupiah } from '../utils/helpers';

const SATUAN_OPTIONS = ['pcs', 'kg', 'gram', 'liter', 'ml', 'lusin', 'box', 'pack', 'buah', 'unit'];

const FormProduk = ({ visible, onClose, onSave, initialData }) => {
  const isEdit = !!initialData;
  const [form, setForm] = useState(
    initialData
      ? { ...initialData, hargaJual: String(initialData.hargaJual), hargaModal: String(initialData.hargaModal) }
      : { nama: '', hargaJual: '', hargaModal: '', satuan: 'pcs' }
  );
  const [errors, setErrors] = useState({});

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const margin =
    parseFloat(form.hargaJual) > 0
      ? (((parseFloat(form.hargaJual) - parseFloat(form.hargaModal)) / parseFloat(form.hargaJual)) * 100).toFixed(1)
      : 0;

  const validate = () => {
    const err = {};
    if (!form.nama.trim()) err.nama = 'Nama produk wajib diisi';
    if (!form.hargaJual || parseFloat(form.hargaJual) <= 0) err.hargaJual = 'Harga jual wajib diisi';
    if (!form.hargaModal || parseFloat(form.hargaModal) <= 0) err.hargaModal = 'Harga modal wajib diisi';
    if (parseFloat(form.hargaModal) >= parseFloat(form.hargaJual)) err.hargaModal = 'Harga modal harus lebih kecil dari harga jual';
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave(form);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={modalStyles.container}>
          <View style={modalStyles.header}>
            <TouchableOpacity onPress={onClose}>
              <Text style={modalStyles.cancel}>Batal</Text>
            </TouchableOpacity>
            <Text style={modalStyles.title}>{isEdit ? 'Edit Produk' : '➕ Produk Baru'}</Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={modalStyles.save}>Simpan</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: SPACING.xl, paddingBottom: 60 }}>
            <InputField label="Nama Produk" value={form.nama} onChangeText={set('nama')}
              placeholder="Contoh: Mie Goreng, Sabun Cuci..." error={errors.nama} required />
            <InputField label="Harga Jual" value={form.hargaJual} onChangeText={set('hargaJual')}
              keyboardType="numeric" prefix="Rp" error={errors.hargaJual} required />
            <InputField label="Harga Modal" value={form.hargaModal} onChangeText={set('hargaModal')}
              keyboardType="numeric" prefix="Rp" error={errors.hargaModal} required />

            {/* Preview margin */}
            {parseFloat(form.hargaJual) > 0 && parseFloat(form.hargaModal) > 0 && (
              <View style={modalStyles.marginBox}>
                <Text style={modalStyles.marginText}>
                  💰 Untung/unit: {formatRupiah(parseFloat(form.hargaJual) - parseFloat(form.hargaModal))}
                </Text>
                <Text style={modalStyles.marginText}>📈 Margin: {margin}%</Text>
              </View>
            )}

            {/* Satuan */}
            <Text style={modalStyles.satuanLabel}>Satuan</Text>
            <View style={modalStyles.satuanGrid}>
              {SATUAN_OPTIONS.map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => set('satuan')(s)}
                  style={[modalStyles.satuanBtn, form.satuan === s && modalStyles.satuanBtnActive]}
                >
                  <Text style={[modalStyles.satuanText, form.satuan === s && modalStyles.satuanTextActive]}>
                    {s}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default function ProdukScreen({ navigation }) {
  const { produk, tambahProduk, editProduk, hapusProduk, statsProduk } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState(null);

  const handleTambah = async (form) => {
    await tambahProduk(form);
  };

  const handleEdit = async (form) => {
    await editProduk(editData.id, form);
    setEditData(null);
  };

  const handleHapus = (p) => {
    const stats = statsProduk(p.id);
    Alert.alert(
      'Hapus Produk',
      `Hapus "${p.nama}"?${stats.jumlahTransaksi > 0 ? `\n\nProduk ini memiliki ${stats.jumlahTransaksi} transaksi. Data transaksi tetap tersimpan.` : ''}`,
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => hapusProduk(p.id) },
      ]
    );
  };

  const renderItem = ({ item: p }) => {
    const stats = statsProduk(p.id);
    const margin = p.hargaJual > 0 ? (((p.hargaJual - p.hargaModal) / p.hargaJual) * 100).toFixed(1) : 0;

    return (
      <Card style={styles.card}>
        {/* Header produk */}
        <View style={styles.cardHeader}>
          <View style={styles.produkIconBox}>
            <Text style={styles.produkIcon}>🛍️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.produkNama}>{p.nama}</Text>
            <Text style={styles.produkSatuan}>per {p.satuan}</Text>
          </View>
          <View style={styles.marginBadge}>
            <Text style={styles.marginBadgeText}>{margin}% margin</Text>
          </View>
        </View>

        <Divider margin={SPACING.sm} />

        {/* Harga */}
        <View style={styles.hargaRow}>
          <View style={styles.hargaItem}>
            <Text style={styles.hargaLabel}>Harga Jual</Text>
            <Text style={styles.hargaJual}>{formatRupiah(p.hargaJual)}</Text>
          </View>
          <View style={styles.hargaItem}>
            <Text style={styles.hargaLabel}>Harga Modal</Text>
            <Text style={styles.hargaModal}>{formatRupiah(p.hargaModal)}</Text>
          </View>
          <View style={styles.hargaItem}>
            <Text style={styles.hargaLabel}>Untung/unit</Text>
            <Text style={styles.hargaUntung}>{formatRupiah(p.hargaJual - p.hargaModal)}</Text>
          </View>
        </View>

        {/* Statistik produk */}
        {stats.jumlahTransaksi > 0 && (
          <View style={styles.statsRow}>
            <View style={styles.statsItem}>
              <Text style={styles.statsValue}>{stats.jumlahTransaksi}</Text>
              <Text style={styles.statsLabel}>Transaksi</Text>
            </View>
            <View style={styles.statsItem}>
              <Text style={styles.statsValue}>{stats.totalQty}</Text>
              <Text style={styles.statsLabel}>Unit Terjual</Text>
            </View>
            <View style={styles.statsItem}>
              <Text style={[styles.statsValue, { color: COLORS.success }]}>
                {formatRupiah(stats.totalKeuntungan)}
              </Text>
              <Text style={styles.statsLabel}>Total Untung</Text>
            </View>
          </View>
        )}

        {/* Tombol aksi */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => { setEditData(p); setShowForm(true); }}
          >
            <Text style={styles.editBtnText}>✏️ Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.hapusBtn} onPress={() => handleHapus(p)}>
            <Text style={styles.hapusBtnText}>🗑️ Hapus</Text>
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Daftar Produk</Text>
        <TouchableOpacity
          onPress={() => { setEditData(null); setShowForm(true); }}
          style={styles.addBtn}
        >
          <Text style={{ color: COLORS.primaryDark, fontWeight: '800', fontSize: 20 }}>+</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={produk}
        keyExtractor={(p) => p.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: SPACING.xl, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <TouchableOpacity
            style={styles.tambahBanner}
            onPress={() => { setEditData(null); setShowForm(true); }}
            activeOpacity={0.85}
          >
            <Text style={styles.tambahBannerIcon}>➕</Text>
            <Text style={styles.tambahBannerText}>Tambah Produk Baru</Text>
          </TouchableOpacity>
        }
        ListEmptyComponent={
          <EmptyState
            icon="🛍️"
            title="Belum ada produk"
            subtitle="Tambahkan produk pertama Anda"
            action="+ Tambah Produk"
            onAction={() => setShowForm(true)}
          />
        }
      />

      <FormProduk
        visible={showForm}
        onClose={() => { setShowForm(false); setEditData(null); }}
        onSave={editData ? handleEdit : handleTambah}
        initialData={editData}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 50, paddingBottom: 16, paddingHorizontal: SPACING.xl,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  backBtn: {
    width: 40, height: 40, borderRadius: RADIUS.full,
    backgroundColor: COLORS.white + '22', alignItems: 'center', justifyContent: 'center',
  },
  backIcon: { color: COLORS.white, fontSize: 20, fontWeight: '700' },
  headerTitle: { fontSize: FONTS.sizes.xl, fontWeight: '800', color: COLORS.white },
  addBtn: {
    width: 40, height: 40, borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center',
  },

  tambahBanner: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
    ...SHADOWS.medium,
  },
  tambahBannerIcon: { fontSize: 20 },
  tambahBannerText: { color: COLORS.white, fontWeight: '800', fontSize: FONTS.sizes.lg },

  card: { marginBottom: SPACING.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  produkIconBox: {
    width: 44, height: 44, borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center', justifyContent: 'center',
  },
  produkIcon: { fontSize: 22 },
  produkNama: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.textPrimary },
  produkSatuan: { fontSize: FONTS.sizes.xs, color: COLORS.textSecondary, marginTop: 2 },
  marginBadge: {
    backgroundColor: COLORS.success + '20',
    paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full,
  },
  marginBadgeText: { fontSize: FONTS.sizes.xs, color: COLORS.success, fontWeight: '700' },

  hargaRow: { flexDirection: 'row', gap: SPACING.sm },
  hargaItem: { flex: 1, alignItems: 'center' },
  hargaLabel: { fontSize: FONTS.sizes.xs, color: COLORS.textSecondary, marginBottom: 2 },
  hargaJual: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.primary },
  hargaModal: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.textPrimary },
  hargaUntung: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.success },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    marginTop: SPACING.sm,
  },
  statsItem: { flex: 1, alignItems: 'center' },
  statsValue: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.textPrimary },
  statsLabel: { fontSize: FONTS.sizes.xs, color: COLORS.textSecondary, marginTop: 2 },

  actionRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md },
  editBtn: {
    flex: 1, paddingVertical: SPACING.sm, borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary + '15', alignItems: 'center',
  },
  editBtnText: { fontSize: FONTS.sizes.sm, color: COLORS.primary, fontWeight: '700' },
  hapusBtn: {
    flex: 1, paddingVertical: SPACING.sm, borderRadius: RADIUS.sm,
    backgroundColor: COLORS.danger + '15', alignItems: 'center',
  },
  hapusBtnText: { fontSize: FONTS.sizes.sm, color: COLORS.danger, fontWeight: '700' },
});

const modalStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: SPACING.xl,
    backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  title: { fontSize: FONTS.sizes.lg, fontWeight: '800', color: COLORS.textPrimary },
  cancel: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary },
  save: { fontSize: FONTS.sizes.md, color: COLORS.primary, fontWeight: '700' },

  marginBox: {
    backgroundColor: COLORS.successLight,
    borderRadius: RADIUS.sm, padding: SPACING.md,
    flexDirection: 'row', justifyContent: 'space-around',
    marginBottom: SPACING.md,
  },
  marginText: { fontSize: FONTS.sizes.sm, color: COLORS.success, fontWeight: '600' },

  satuanLabel: { fontSize: FONTS.sizes.sm, fontWeight: '600', color: COLORS.textPrimary, marginBottom: SPACING.sm },
  satuanGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  satuanBtn: {
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full, borderWidth: 1.5, borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  satuanBtnActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  satuanText: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary },
  satuanTextActive: { color: COLORS.white, fontWeight: '700' },
});
