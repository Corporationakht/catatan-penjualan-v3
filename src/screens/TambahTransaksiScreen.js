// src/screens/TambahTransaksiScreen.js
import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { InputField, Button, Card, RowInfo, Divider } from '../components/UIComponents';
import { COLORS, SPACING, FONTS, RADIUS, SHADOWS } from '../utils/constants';
import { formatRupiah, getTanggalHariIni } from '../utils/helpers';

export default function TambahTransaksiScreen({ navigation }) {
  const { produk, tambahTransaksi } = useApp();

  const [selectedProdukId, setSelectedProdukId] = useState(produk[0]?.id || null);
  const [form, setForm] = useState({ qty: '', pembeli: '', tanggal: getTanggalHariIni(), catatanTambahan: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const selectedProduk = produk.find((p) => p.id === selectedProdukId) || produk[0];
  const qty = parseInt(form.qty) || 0;

  const preview = selectedProduk && qty > 0 ? {
    totalPenjualan: qty * selectedProduk.hargaJual,
    totalModal: qty * selectedProduk.hargaModal,
    keuntungan: qty * (selectedProduk.hargaJual - selectedProduk.hargaModal),
    margin: selectedProduk.hargaJual > 0
      ? (((selectedProduk.hargaJual - selectedProduk.hargaModal) / selectedProduk.hargaJual) * 100)
      : 0,
  } : null;

  const validate = () => {
    const err = {};
    if (!selectedProdukId) err.produk = 'Pilih produk terlebih dahulu';
    if (!form.qty || parseInt(form.qty) <= 0) err.qty = 'Qty harus lebih dari 0';
    if (!form.tanggal) err.tanggal = 'Tanggal harus diisi';
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSimpan = async () => {
    if (!validate()) return;
    setLoading(true);
    const result = await tambahTransaksi({ produkId: selectedProdukId, ...form });
    setLoading(false);
    if (result) {
      Alert.alert(
        '✅ Berhasil!',
        `${result.noTransaksi}\n${result.namaProduk} x${result.qty}\nKeuntungan: ${formatRupiah(result.keuntungan)}`,
        [
          { text: 'Tambah Lagi', onPress: () => setForm({ qty: '', pembeli: '', tanggal: getTanggalHariIni(), catatanTambahan: '' }) },
          { text: 'Kembali', onPress: () => navigation.goBack() },
        ]
      );
    } else {
      Alert.alert('❌ Gagal', 'Terjadi kesalahan. Coba lagi.');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Catat Penjualan</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: SPACING.xl, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

          {/* Pilih Produk */}
          <Text style={styles.sectionLabel}>🛍️ Pilih Produk</Text>
          {errors.produk && <Text style={styles.errorText}>{errors.produk}</Text>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.lg }}>
            <View style={{ flexDirection: 'row', gap: SPACING.sm, paddingVertical: 4 }}>
              {produk.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setSelectedProdukId(p.id)}
                  style={[styles.produkChip, selectedProdukId === p.id && styles.produkChipActive]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.produkChipNama, selectedProdukId === p.id && styles.produkChipNamaActive]}>
                    {p.nama}
                  </Text>
                  <Text style={[styles.produkChipHarga, selectedProdukId === p.id && styles.produkChipHargaActive]}>
                    {formatRupiah(p.hargaJual)}/{p.satuan}
                  </Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.produkChipAdd}
                onPress={() => navigation.navigate('Produk')}
              >
                <Text style={styles.produkChipAddText}>➕ Produk Baru</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Info produk terpilih */}
          {selectedProduk && (
            <Card style={styles.selectedCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.selectedNama}>✅ {selectedProduk.nama}</Text>
                <Text style={styles.selectedHarga}>{formatRupiah(selectedProduk.hargaJual)}/{selectedProduk.satuan}</Text>
              </View>
              <Text style={styles.selectedUntung}>
                Untung/unit: {formatRupiah(selectedProduk.hargaJual - selectedProduk.hargaModal)}
              </Text>
            </Card>
          )}

          <InputField
            label="Jumlah (Qty)" value={form.qty}
            onChangeText={(v) => setForm({ ...form, qty: v.replace(/[^0-9]/g, '') })}
            placeholder="0" keyboardType="numeric"
            suffix={selectedProduk?.satuan || 'unit'}
            error={errors.qty} required
          />
          <InputField
            label="Tanggal" value={form.tanggal}
            onChangeText={(v) => setForm({ ...form, tanggal: v })}
            placeholder="YYYY-MM-DD" error={errors.tanggal} required
          />
          <InputField
            label="Nama Pembeli" value={form.pembeli}
            onChangeText={(v) => setForm({ ...form, pembeli: v })}
            placeholder="Opsional"
          />
          <InputField
            label="Catatan" value={form.catatanTambahan}
            onChangeText={(v) => setForm({ ...form, catatanTambahan: v })}
            placeholder="Catatan opsional..." multiline numberOfLines={2}
          />

          {/* Preview */}
          {preview && (
            <Card style={styles.previewCard}>
              <Text style={styles.previewTitle}>📊 Preview Transaksi</Text>
              <Divider margin={SPACING.sm} />
              <RowInfo label="Produk" value={selectedProduk.nama} />
              <RowInfo label={`Qty`} value={`${qty} ${selectedProduk.satuan}`} />
              <RowInfo label="Harga Satuan" value={formatRupiah(selectedProduk.hargaJual)} />
              <RowInfo label="Total Penjualan" value={formatRupiah(preview.totalPenjualan)} bold />
              <Divider margin={SPACING.xs} />
              <RowInfo label="Total Modal" value={formatRupiah(preview.totalModal)} />
              <RowInfo label="Keuntungan" value={formatRupiah(preview.keuntungan)} valueColor={COLORS.success} bold />
              <RowInfo label="Margin" value={`${preview.margin.toFixed(1)}%`} valueColor={COLORS.primaryLight} />
            </Card>
          )}

          <Button title="Simpan Transaksi" onPress={handleSimpan} loading={loading} icon="💾" style={{ marginTop: SPACING.md }} />
          <Button title="Batal" onPress={() => navigation.goBack()} variant="outline" style={{ marginTop: SPACING.sm }} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.primary, paddingTop: 50, paddingBottom: 16,
    paddingHorizontal: SPACING.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  backBtn: { width: 40, height: 40, borderRadius: RADIUS.full, backgroundColor: COLORS.white + '22', alignItems: 'center', justifyContent: 'center' },
  backIcon: { color: COLORS.white, fontSize: 20, fontWeight: '700' },
  headerTitle: { fontSize: FONTS.sizes.xl, fontWeight: '800', color: COLORS.white },

  sectionLabel: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.sm },
  errorText: { fontSize: FONTS.sizes.xs, color: COLORS.danger, marginBottom: SPACING.sm },

  produkChip: {
    backgroundColor: COLORS.white, borderWidth: 1.5, borderColor: COLORS.border,
    borderRadius: RADIUS.lg, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    minWidth: 110, ...SHADOWS.small,
  },
  produkChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  produkChipNama: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.textPrimary },
  produkChipNamaActive: { color: COLORS.white },
  produkChipHarga: { fontSize: FONTS.sizes.xs, color: COLORS.textSecondary, marginTop: 2 },
  produkChipHargaActive: { color: COLORS.white + 'CC' },
  produkChipAdd: {
    borderWidth: 1.5, borderColor: COLORS.accent, borderStyle: 'dashed',
    borderRadius: RADIUS.lg, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    minWidth: 110, alignItems: 'center', justifyContent: 'center',
  },
  produkChipAddText: { fontSize: FONTS.sizes.sm, color: COLORS.accent, fontWeight: '700' },

  selectedCard: { backgroundColor: COLORS.primary + '10', borderWidth: 1, borderColor: COLORS.primary + '30', marginBottom: SPACING.md },
  selectedNama: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.primary },
  selectedHarga: { fontSize: FONTS.sizes.sm, fontWeight: '600', color: COLORS.textSecondary },
  selectedUntung: { fontSize: FONTS.sizes.xs, color: COLORS.success, marginTop: 4 },

  previewCard: { backgroundColor: COLORS.successLight, borderWidth: 1.5, borderColor: COLORS.success + '40', marginTop: SPACING.md },
  previewTitle: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.textPrimary },
});
