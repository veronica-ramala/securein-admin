import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, SafeAreaView, Image, ActivityIndicator, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Calendar, Clock, CircleCheck as CheckCircle, Circle as XCircle, X, AlertCircle, Zap } from 'lucide-react-native';
import { adminApi } from '@/lib/adminApi';

interface Event {
  id: string;
  title: string;
  organizer: string;
  date: string;
  time: string;
  location: string;
  category: string;
  status: 'pending' | 'approved' | 'flagged' | 'rejected';
  description?: string;
  attendees?: number;
  createdAt: string;
  image?: string;
}

export default function Events() {
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'flagged' | 'rejected'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminApi.getPendingEvents();
      
      if (response.success && response.data) {
        const mappedEvents: Event[] = (response.data as any[]).map((e) => ({
          id: e.id,
          title: e.title || 'Untitled Event',
          organizer: e.organizer || e.organized_by || 'Unknown',
          date: e.date || e.fromdate || new Date().toISOString().split('T')[0],
          time: e.time || e.starttime || '10:00 AM',
          location: e.location || 'TBD',
          category: e.category || 'regular',
          status: (e.status || 'pending') as 'pending' | 'approved' | 'flagged' | 'rejected',
          description: e.description || e.note || '',
          attendees: e.attendees || 0,
          createdAt: e.created_at || e.createdat || new Date().toISOString(),
          image: e.image || 'https://images.pexels.com/photos/3957987/pexels-photo-3957987.jpeg?auto=compress&cs=tinysrgb&w=400&h=200&fit=crop'
        }));
        setEvents(mappedEvents);
      } else {
        setError(response.error || 'Failed to load events');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
      console.error('Error fetching events:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (eventId: string) => {
    try {
      setActionLoading(eventId);
      const response = await adminApi.approveEvent(eventId);
      if (response.success) {
        Alert.alert('Success', 'Event approved successfully');
        closeModal();
        fetchEvents();
      } else {
        Alert.alert('Error', response.error || 'Failed to approve event');
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to approve event');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (eventId: string, reason?: string) => {
    try {
      setActionLoading(eventId);
      const response = await adminApi.rejectEvent(eventId, reason);
      if (response.success) {
        Alert.alert('Success', 'Event rejected successfully');
        closeModal();
        fetchEvents();
      } else {
        Alert.alert('Error', response.error || 'Failed to reject event');
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to reject event');
    } finally {
      setActionLoading(null);
    }
  };

  const handleFlag = async (eventId: string, reason?: string) => {
    try {
      setActionLoading(eventId);
      const response = await adminApi.flagEvent(eventId, reason);
      if (response.success) {
        Alert.alert('Success', 'Event flagged for review');
        closeModal();
        fetchEvents();
      } else {
        Alert.alert('Error', response.error || 'Failed to flag event');
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to flag event');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#F59E0B';
      case 'approved': return '#10B981';
      case 'flagged': return '#F59E0B';
      case 'rejected': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'regular': return '#3B82F6';
      case 'special': return '#8B5CF6';
      default: return '#6B7280';
    }
  };

  const openEventDetail = (event: Event) => {
    setSelectedEvent(event);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedEvent(null);
  };

  const filteredEvents = filterStatus === 'all' ? events : events.filter(e => e.status === filterStatus);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#0077B6', '#00B4D8', '#90CAF9']}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Events</Text>
          </View>
        </LinearGradient>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#0077B6" />
          <Text style={{ marginTop: 16, color: '#6B7280' }}>Loading events...</Text>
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
            <Text style={styles.headerTitle}>Events</Text>
          </View>
        </LinearGradient>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
          <Text style={{ color: '#EF4444', fontSize: 16, fontWeight: 'bold', marginBottom: 8 }}>Error</Text>
          <Text style={{ color: '#6B7280', textAlign: 'center' }}>{error}</Text>
          <TouchableOpacity 
            style={{ marginTop: 16, backgroundColor: '#0077B6', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 }}
            onPress={fetchEvents}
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
          <Text style={styles.headerTitle}>Events</Text>
          <TouchableOpacity style={styles.refreshButton} onPress={fetchEvents}>
            <Zap color="#FFFFFF" size={24} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content}>
        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{filteredEvents.filter(e => e.status === 'pending').length}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{filteredEvents.filter(e => e.status === 'approved').length}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{filteredEvents.filter(e => e.status === 'flagged').length}</Text>
            <Text style={styles.statLabel}>Flagged</Text>
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          {(['all', 'pending', 'approved', 'flagged'] as const).map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterTab,
                filterStatus === status && styles.filterTabActive
              ]}
              onPress={() => setFilterStatus(status)}
            >
              <Text style={[
                styles.filterTabText,
                filterStatus === status && styles.filterTabTextActive
              ]}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Events List */}
        <View style={styles.section}>
          {filteredEvents.length === 0 ? (
            <View style={styles.emptyState}>
              <Calendar color="#9CA3AF" size={48} />
              <Text style={styles.emptyStateText}>No events found</Text>
            </View>
          ) : (
            filteredEvents.map((event) => (
              <TouchableOpacity 
                key={event.id} 
                style={styles.eventCard}
                onPress={() => openEventDetail(event)}
              >
                <Image source={{ uri: event.image }} style={styles.eventImage} />
                <View style={styles.eventContent}>
                  <View style={styles.eventHeader}>
                    <View style={styles.eventInfo}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.eventTitle} numberOfLines={2}>{event.title}</Text>
                        <Text style={styles.eventOrganizer}>{event.organizer}</Text>
                      </View>
                    </View>
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(event.status) }
                    ]}>
                      <Text style={styles.statusText}>{event.status.toUpperCase()}</Text>
                    </View>
                  </View>

                  <View style={styles.eventDetails}>
                    <View style={styles.detailItem}>
                      <Calendar color="#6B7280" size={14} />
                      <Text style={styles.detailText}>{event.date}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Clock color="#6B7280" size={14} />
                      <Text style={styles.detailText}>{event.time}</Text>
                    </View>
                  </View>

                  {event.status === 'pending' && (
                    <View style={styles.quickActions}>
                      <TouchableOpacity 
                        style={styles.approveButton}
                        onPress={() => handleApprove(event.id)}
                        disabled={actionLoading === event.id}
                      >
                        <CheckCircle color="#FFFFFF" size={14} />
                        <Text style={styles.approveText}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.flagButton}
                        onPress={() => handleFlag(event.id)}
                        disabled={actionLoading === event.id}
                      >
                        <AlertCircle color="#FFFFFF" size={14} />
                        <Text style={styles.flagText}>Flag</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.rejectButton}
                        onPress={() => handleReject(event.id)}
                        disabled={actionLoading === event.id}
                      >
                        <XCircle color="#FFFFFF" size={14} />
                        <Text style={styles.rejectText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Event Detail Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Event Details</Text>
              <TouchableOpacity onPress={closeModal}>
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>
            
            {selectedEvent && (
              <ScrollView style={styles.modalBody}>
                <Image source={{ uri: selectedEvent.image }} style={styles.modalImage} />
                
                <View style={styles.eventHeaderSection}>
                  <View>
                    <Text style={styles.modalEventTitle}>{selectedEvent.title}</Text>
                    <Text style={styles.modalEventOrganizer}>by {selectedEvent.organizer}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedEvent.status) }]}>
                    <Text style={styles.statusText}>{selectedEvent.status.toUpperCase()}</Text>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Event Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date:</Text>
                    <Text style={styles.detailValue}>{selectedEvent.date}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Time:</Text>
                    <Text style={styles.detailValue}>{selectedEvent.time}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Location:</Text>
                    <Text style={styles.detailValue}>{selectedEvent.location}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Category:</Text>
                    <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(selectedEvent.category) }]}>
                      <Text style={styles.categoryText}>{selectedEvent.category}</Text>
                    </View>
                  </View>
                  {selectedEvent.description && (
                    <View style={[styles.detailRow, { alignItems: 'flex-start' }]}>
                      <Text style={styles.detailLabel}>Description:</Text>
                      <Text style={[styles.detailValue, { flex: 1 }]}>{selectedEvent.description}</Text>
                    </View>
                  )}
                </View>
                
                {selectedEvent.status === 'pending' && (
                  <View style={styles.modalActions}>
                    <TouchableOpacity 
                      style={styles.primaryButton}
                      onPress={() => handleApprove(selectedEvent.id)}
                      disabled={actionLoading === selectedEvent.id}
                    >
                      {actionLoading === selectedEvent.id && (
                        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                      )}
                      <CheckCircle color="#FFFFFF" size={16} />
                      <Text style={styles.primaryButtonText}>Approve Event</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.warningButton}
                      onPress={() => handleFlag(selectedEvent.id)}
                      disabled={actionLoading === selectedEvent.id}
                    >
                      {actionLoading === selectedEvent.id && (
                        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                      )}
                      <AlertCircle color="#FFFFFF" size={16} />
                      <Text style={styles.warningButtonText}>Flag for Review</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.dangerButton}
                      onPress={() => handleReject(selectedEvent.id)}
                      disabled={actionLoading === selectedEvent.id}
                    >
                      {actionLoading === selectedEvent.id && (
                        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                      )}
                      <XCircle color="#FFFFFF" size={16} />
                      <Text style={styles.dangerButtonText}>Reject Event</Text>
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
  },
  filterTabActive: {
    backgroundColor: '#0077B6',
  },
  filterTabText: {
    fontSize: 11,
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
  eventCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  eventImage: {
    width: '100%',
    height: 160,
  },
  eventContent: {
    padding: 16,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  eventInfo: {
    flex: 1,
    marginRight: 12,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  eventOrganizer: {
    fontSize: 12,
    color: '#6B7280',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  eventDetails: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 11,
    color: '#6B7280',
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
    borderRadius: 6,
    gap: 4,
  },
  approveText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  flagButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  flagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  rejectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  rejectText: {
    color: '#FFFFFF',
    fontSize: 11,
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
    maxHeight: '85%',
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
    padding: 0,
  },
  modalImage: {
    width: '100%',
    height: 200,
  },
  eventHeaderSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalEventTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  modalEventOrganizer: {
    fontSize: 14,
    color: '#6B7280',
  },
  detailSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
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
    borderBottomColor: '#F9FAFB',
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
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalActions: {
    padding: 20,
    gap: 12,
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
  warningButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  warningButtonText: {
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
