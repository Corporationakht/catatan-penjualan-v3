// src/context/AppContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateId, generateNoTransaksi } from '../utils/helpers';

const AppContext = createContext();

const STORAGE_KEYS = {
  PENGATURAN: '@catatan_penjualan:pengaturan',
  TRANSAKSI: '@catatan_penjualan:transaksi',
  PRODUK: '@catatan_penjualan:produk',
};

const DEFAULT_PENGATURAN = {
  namaToko: 'Toko Saya',
  namaPemilik: '',
  stokAwal: 100,
  targetBulanan: 200,
};

const DEFAULT_PRODUK = [
  { id: 'default', nama: 'Produk A', hargaJual: 50000, hargaModal: 30000, satuan: 'pcs', aktif: true },
];

export const AppProvider = ({ children }) => {
  const [pengaturan, setPengaturan] = useState(DEFAULT_PENGATURAN);
  const [produk, setProduk] = useState(DEFAULT_PRODUK);
  const [transaksi, setTransaksi] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [storedPengaturan, storedTransaksi, storedProduk] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.PENGATURAN),
        AsyncStorage.getItem(STORAGE_KEYS.TRANSAKSI),
        AsyncStorage.getItem(STORAGE_KEYS.PRODUK),
      ]);
      if (storedPengaturan) setPengaturan(JSON.parse(storedPengaturan));
      if (storedTransaksi) setTransaksi(JSON.parse(storedTransaksi));
      if (storedProduk) setProduk(JSON.parse(storedProduk));
    } catch (e) {
      console.error('Error loading data:', e);
    } finally {
      setLoading(false);
    }
  };

  const simpanPengaturan = async (data) => {
    try {
      const updated = {
        ...pengaturan, ...data,
        stokAwal: parseInt(data.stokAwal) || 0,
        targetBulanan: parseInt(data.targetBulanan) || 0,
      };
      await AsyncStorage.setItem(STORAGE_KEYS.PENGATURAN, JSON.stringify(updated));
      setPengaturan(updated);
      return true;
    } catch (e) { return false; }
  };

  // ── PRODUK CRUD ──────────────────────────────────────────────
  const tambahProduk = async (data) => {
    try {
      const newProduk = {
        id: generateId(),
        nama: data.nama,
        hargaJual: parseFloat(data.hargaJual) || 0,
        hargaModal: parseFloat(data.hargaModal) || 0,
        satuan: data.satuan || 'pcs',
        aktif: true,
        createdAt: new Date().toISOString(),
      };
      const updated = [...produk, newProduk];
      await AsyncStorage.setItem(STORAGE_KEYS.PRODUK, JSON.stringify(updated));
      setProduk(updated);
      return newProduk;
    } catch (e) { return null; }
  };

  const editProduk = async (id, data) => {
    try {
      const updated = produk.map((p) =>
        p.id === id
          ? { ...p, ...data, hargaJual: parseFloat(data.hargaJual) || 0, hargaModal: parseFloat(data.hargaModal) || 0 }
          : p
      );
      await AsyncStorage.setItem(STORAGE_KEYS.PRODUK, JSON.stringify(updated));
      setProduk(updated);
      return true;
    } catch (e) { return false; }
  };

  const hapusProduk = async (id) => {
    try {
      const updated = produk.filter((p) => p.id !== id);
      await AsyncStorage.setItem(STORAGE_KEYS.PRODUK, JSON.stringify(updated));
      setProduk(updated);
      return true;
    } catch (e) { return false; }
  };

  // ── TRANSAKSI CRUD ───────────────────────────────────────────
  const tambahTransaksi = async ({ produkId, qty, pembeli, tanggal, catatanTambahan }) => {
    try {
      const selectedProduk = produk.find((p) => p.id === produkId) || produk[0];
      if (!selectedProduk) return null;

      const index = transaksi.length + 1;
      const qtyNum = parseInt(qty) || 0;
      const hargaJual = parseFloat(selectedProduk.hargaJual) || 0;
      const hargaModal = parseFloat(selectedProduk.hargaModal) || 0;
      const totalPenjualan = qtyNum * hargaJual;
      const totalModal = qtyNum * hargaModal;
      const keuntungan = totalPenjualan - totalModal;
      const margin = totalPenjualan > 0 ? (keuntungan / totalPenjualan) * 100 : 0;

      const newTransaksi = {
        id: generateId(),
        noTransaksi: generateNoTransaksi(index),
        tanggal: tanggal || new Date().toISOString().split('T')[0],
        pembeli: pembeli || '',
        produkId: selectedProduk.id,
        namaProduk: selectedProduk.nama,
        satuan: selectedProduk.satuan,
        qty: qtyNum,
        hargaJual,
        hargaModal,
        totalPenjualan,
        totalModal,
        keuntungan,
        margin,
        catatanTambahan: catatanTambahan || '',
        createdAt: new Date().toISOString(),
      };

      const updated = [newTransaksi, ...transaksi];
      await AsyncStorage.setItem(STORAGE_KEYS.TRANSAKSI, JSON.stringify(updated));
      setTransaksi(updated);
      return newTransaksi;
    } catch (e) { return null; }
  };

  const hapusTransaksi = async (id) => {
    try {
      const updated = transaksi.filter((t) => t.id !== id);
      await AsyncStorage.setItem(STORAGE_KEYS.TRANSAKSI, JSON.stringify(updated));
      setTransaksi(updated);
      return true;
    } catch (e) { return false; }
  };

  const clearAllData = async () => {
    try {
      await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
      setPengaturan(DEFAULT_PENGATURAN);
      setProduk(DEFAULT_PRODUK);
      setTransaksi([]);
    } catch (e) {}
  };

  // ── STATISTIK GLOBAL ─────────────────────────────────────────
  const stats = {
    totalQty: transaksi.reduce((s, t) => s + (parseInt(t.qty) || 0), 0),
    totalPenjualan: transaksi.reduce((s, t) => s + (parseFloat(t.totalPenjualan) || 0), 0),
    totalModal: transaksi.reduce((s, t) => s + (parseFloat(t.totalModal) || 0), 0),
    totalKeuntungan: transaksi.reduce((s, t) => s + (parseFloat(t.keuntungan) || 0), 0),
    jumlahTransaksi: transaksi.length,
    jumlahProduk: produk.length,
    get margin() {
      return this.totalPenjualan > 0 ? (this.totalKeuntungan / this.totalPenjualan) * 100 : 0;
    },
  };

  // Statistik per produk
  const statsProduk = (produkId) => {
    const filtered = transaksi.filter((t) => t.produkId === produkId);
    return {
      totalQty: filtered.reduce((s, t) => s + (parseInt(t.qty) || 0), 0),
      totalPenjualan: filtered.reduce((s, t) => s + (parseFloat(t.totalPenjualan) || 0), 0),
      totalKeuntungan: filtered.reduce((s, t) => s + (parseFloat(t.keuntungan) || 0), 0),
      jumlahTransaksi: filtered.length,
    };
  };

  return (
    <AppContext.Provider value={{
      pengaturan, produk, transaksi, loading, stats,
      simpanPengaturan,
      tambahProduk, editProduk, hapusProduk,
      tambahTransaksi, hapusTransaksi,
      clearAllData, statsProduk,
      reloadData: loadData,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
