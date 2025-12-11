import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, SafeAreaView, Image, ActivityIndicator, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Calendar, CircleCheck as CheckCircle, Circle as XCircle, X, Ticket } from 'lucide-react-native';
import { adminApi } from '@/lib/adminApi';

interface Pass {
  id: string;
  type: 'visitor' | 'delivery' | 'cab';
  residentName: string;
  unit: string;
  date: string;
  time?: string;
  status: 'pending' | 'approved' | 'rejected';
  reason?: string;
  details?: string;
  createdAt: string;
  residentAvatar: string;
}

export default function Passes() {
  const [selectedPass, setSelectedPass] = useState<Pass | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [passes, setPasses] = useState<Pass[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'visitor' | 'delivery' | 'cab'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchPasses();
  }, []);

  const fetchPasses = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminApi.getPendingPasses('all');
      
      if (response.success && response.data) {
        const mappedPasses: Pass[] = (response.data as any[]).map((p) => ({
          id: p.id,
          type: (p.pass_type || p.type || 'visitor') as 'visitor' | 'delivery' | 'cab',
          residentName: p.resident_name || 'Unknown',
          unit: p.unit || p.flat_number || 'N/A',
          date: p.date || p.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
          time: p.time || '10:00 AM',
          status: (p.status || 'pending') as 'pending' | 'approved' | 'rejected',
          reason: p.reason || p.purpose || '',
          details: p.details || p.description || '',
          createdAt: p.created_at || new Date().toISOString(),
          residentAvatar: 'https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&fit=crop'
        }));
        setPasses(mappedPasses);
      } else {
        setError(response.error || 'Failed to load passes');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load passes');
      console.error('Error fetching passes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (passId: string, passType: 'visitor' | 'delivery' | 'cab') => {
    try {
      setActionLoading(passId);
      const response = await adminApi.approvePass(passId, passType);
      if (response.success) {
        Alert.alert('Success', 'Pass approved successfully');
        closeModal();
        fetchPasses();
      } else {
        Alert.alert('Error', response.error || 'Failed to approve pass');
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to approve pass');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (passId: string, passType: 'visitor' | 'delivery' | 'cab') => {
    try {
      setActionLoading(passId);
      const response = await adminApi.rejectPass(passId, passType);
      if (response.success) {
        Alert.alert('Success', 'Pass rejected successfully');
        closeModal();
        fetchPasses();
      } else {
        Alert.alert('Error', response.error || 'Failed to reject pass');
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to reject pass');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#F59E0B';
      case 'approved': return '#10B981';
      case 'rejected': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'visitor': return '#3B82F6';
      case 'delivery': return '#8B5CF6';
      case 'cab': return '#EC4899';
      default: return '#6B7280';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'visitor': return 'Visitor';
      case 'delivery': return 'Delivery';
      case 'cab': return 'Cab';
      default: return type;
    }
  };

  const openPassDetail = (pass: Pass) => {
    setSelectedPass(pass);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedPass(null);
  };

  const filteredPasses = filterType === 'all' ? passes : passes.filter(p => p.type === filterType);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#0077B6', '#00B4D8', '#90CAF9']}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Passes</Text>
          </View>
        </LinearGradient>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#0077B6" />
          <Text style={{ marginTop: 16, color: '#6B7280' }}>Loading passes...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#0077B6', '#00B4D8', '#90CAF9']}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Passes</Text>
          </View>
        </LinearGradient>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
          <Text style={{ color: '#EF4444', fontSize: 16, fontWeight: 'bold', marginBottom: 8 }}>Error</Text>
          <Text style={{ color: '#6B7280', textAlign: 'center' }}>{error}</Text>
          <TouchableOpacity 
            style={{ marginTop: 16, backgroundColor: '#0077B6', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 }}
            onPress={fetchPasses}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#0077B6', '#00B4D8', '#90CAF9']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Passes</Text>
          <TouchableOpacity style={styles.refreshButton} onPress={fetchPasses}>
            <Ticket color="#FFFFFF" size={24} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content}>
        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{filteredPasses.filter(p => p.status === 'pending').length}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{filteredPasses.filter(p => p.status === 'approved').length}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{filteredPasses.filter(p => p.status === 'rejected').length}</Text>
            <Text style={styles.statLabel}>Rejected</Text>
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          {(['all', 'visitor', 'delivery', 'cab'] as const).map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.filterTab,
                filterType === type && styles.filterTabActive
              ]}
              onPress={() => setFilterType(type)}
            >
              <Text style={[
                styles.filterTabText,
                filterType === type && styles.filterTabTextActive
              ]}>
                {type === 'all' ? 'All' : getTypeLabel(type)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Passes List */}
        <View style={styles.section}>
          {filteredPasses.length === 0 ? (
            <View style={styles.emptyState}>
              <Ticket color="#9CA3AF" size={48} />
              <Text style={styles.emptyStateText}>No passes found</Text>
            </View>
          ) : (
            filteredPasses.map((pass) => (
              <TouchableOpacity 
                key={pass.id} 
                style={styles.passCard}
                onPress={() => openPassDetail(pass)}
              >
                <View style={styles.passHeader}>
                  <View style={styles.passInfo}>
                    <Image source={{ uri: pass.residentAvatar }} style={styles.residentAvatar} />
                    <View style={styles.passDetails}>
                      <View style={styles.passTypeRow}>
                        <View style={[styles.typeBadge, { backgroundColor: getTypeColor(pass.type) }]}>
                          <Text style={styles.typeText}>{getTypeLabel(pass.type)}</Text>
                        </View>
                        <Text style={styles.residentName}>{pass.residentName}</Text>
                      </View>
                      <Text style={styles.unitText}>{pass.unit}</Text>
                      <View style={styles.passDetailRow}>
                        <Calendar color="#6B7280" size={12} />
                        <Text style={styles.passDetailText}>{pass.date}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(pass.status) }
                  ]}>
                    <Text style={styles.statusText}>{pass.status.toUpperCase()}</Text>
                  </View>
                </View>
                
                {pass.status === 'pending' && (
                  <View style={styles.quickActions}>
                    <TouchableOpacity 
                      style={styles.approveButton}
                      onPress={() => handleApprove(pass.id, pass.type)}
                      disabled={actionLoading === pass.id}
                    >
                      <CheckCircle color="#FFFFFF" size={16} />
                      <Text style={styles.approveText}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.rejectButton}
                      onPress={() => handleReject(pass.id, pass.type)}
                      disabled={actionLoading === pass.id}
                    >
                      <XCircle color="#FFFFFF" size={16} />
                      <Text style={styles.rejectText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Pass Detail Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pass Details</Text>
              <TouchableOpacity onPress={closeModal}>
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>
            
            {selectedPass && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalResidentInfo}>
                  <Image source={{ uri: selectedPass.residentAvatar }} style={styles.modalAvatar} />
                  <View>
                    <Text style={styles.modalResidentName}>{selectedPass.residentName}</Text>
                    <Text style={styles.modalResidentUnit}>{selectedPass.unit}</Text>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Pass Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Type:</Text>
                    <View style={[styles.typeBadge, { backgroundColor: getTypeColor(selectedPass.type) }]}>
                      <Text style={styles.typeText}>{getTypeLabel(selectedPass.type)}</Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date:</Text>
                    <Text style={styles.detailValue}>{selectedPass.date}</Text>
                  </View>
                  {selectedPass.time && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Time:</Text>
                      <Text style={styles.detailValue}>{selectedPass.time}</Text>
                    </View>
                  )}
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Status:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedPass.status) }]}>
                      <Text style={styles.statusText}>{selectedPass.status.toUpperCase()}</Text>
                    </View>
                  </View>
                  {selectedPass.reason && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Reason:</Text>
                      <Text style={styles.detailValue}>{selectedPass.reason}</Text>
                    </View>
                  )}
                  {selectedPass.details && (
                    <View style={[styles.detailRow, { alignItems: 'flex-start' }]}>
                      <Text style={styles.detailLabel}>Details:</Text>
                      <Text style={[styles.detailValue, { flex: 1 }]}>{selectedPass.details}</Text>
                    </View>
                  )}
                </View>
                
                {selectedPass.status === 'pending' && (
                  <View style={styles.modalActions}>
                    <TouchableOpacity 
                      style={styles.primaryButton}
                      onPress={() => handleApprove(selectedPass.id, selectedPass.type)}
                      disabled={actionLoading === selectedPass.id}
                    >
                      {actionLoading === selectedPass.id && (
                        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                      )}
                      <CheckCircle color="#FFFFFF" size={16} />
                      <Text style={styles.primaryButtonText}>Approve Pass</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.dangerButton}
                      onPress={() => handleReject(selectedPass.id, selectedPass.type)}
                      disabled={actionLoading === selectedPass.id}
                    >
                      {actionLoading === selectedPass.id && (
                        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                      )}
                      <XCircle color="#FFFFFF" size={16} />
                      <Text style={styles.dangerButtonText}>Reject Pass</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  refreshButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0077B6',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
  },
  filterTabActive: {
    backgroundColor: '#0077B6',
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },
  section: {
    marginBottom: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 16,
  },
  passCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  passHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  passInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  residentAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  passDetails: {
    flex: 1,
  },
  passTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 8,
  },
  typeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  residentName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  unitText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  passDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  passDetailText: {
    fontSize: 11,
    color: '#6B7280',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 8,
  },
  approveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  approveText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  rejectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  rejectText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalBody: {
    padding: 20,
  },
  modalResidentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  modalResidentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalResidentUnit: {
    fontSize: 14,
    color: '#6B7280',
  },
  detailSection: {
    marginBottom: 20,
  },
  detailSectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '500',
  },
  modalActions: {
    gap: 12,
    marginTop: 20,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  dangerButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
