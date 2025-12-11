import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, SafeAreaView, Image, Dimensions, Linking, Alert, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Search, Plus, Trash2, Users, Phone, Car, Heart, X, ArrowLeft, Building } from 'lucide-react-native';
import { adminApi } from '@/lib/adminApi';

const { width: screenWidth } = Dimensions.get('window');

interface Resident {
  id: string;
  name: string;
  unit: string;
  phone: string;
  email: string;
  familyMembers: number;
  vehicles: number;
  pets: number;
  status: 'active' | 'inactive';
  joinDate: string;
  avatar: string;
}

export default function Residents() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedResident, setSelectedResident] = useState<Resident | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<number | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
  const [currentView, setCurrentView] = useState<'blocks' | 'floors' | 'residents'>('blocks');
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchResidents();
  }, []);

  const fetchResidents = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminApi.getUsers({ role: 'resident' });
      
      if (response.success && response.data) {
        const mappedResidents: Resident[] = (response.data as any[]).map((user, index) => ({
          id: user.id,
          name: user.username || `Resident ${index + 1}`,
          unit: `B${(index % 4) + 1}-${Math.floor(index / 4) + 1}01`,
          phone: user.phone || '+1 (555) 000-0000',
          email: user.email || '',
          familyMembers: 2,
          vehicles: 1,
          pets: 0,
          status: (user.status === 'active' ? 'active' : 'inactive') as 'active' | 'inactive',
          joinDate: user.created_at ? new Date(user.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          avatar: `https://images.pexels.com/photos/${1000000 + Math.floor(Math.random() * 1000)}/pexels-photo-${1000000 + Math.floor(Math.random() * 1000)}.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&fit=crop`
        }));
        setResidents(mappedResidents);
      } else {
        setError(response.error || 'Failed to load residents');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load residents');
      console.error('Error fetching residents:', err);
    } finally {
      setLoading(false);
    }
  };

  // Extract block and floor from unit (e.g., "B1-401" -> block 1, floor 4)
  const getBlockAndFloor = (unit: string) => {
    const [blockPart, unitNumber] = unit.split('-');
    const block = parseInt(blockPart.substring(1)); // Remove 'B' and get number
    const floor = Math.floor(parseInt(unitNumber) / 100);
    return { block, floor };
  };

  // Get all blocks (1-4)
  const blocks = [1, 2, 3, 4];

  // Get residents count per block
  const getBlockResidentCount = (blockNumber: number) => {
    return residents.filter(resident => {
      const { block } = getBlockAndFloor(resident.unit);
      return block === blockNumber;
    }).length;
  };

  // Get floors for selected block
  const getFloorsInBlock = (blockNumber: number) => {
    const floorsSet = new Set<number>();
    residents.forEach(resident => {
      const { block, floor } = getBlockAndFloor(resident.unit);
      if (block === blockNumber) {
        floorsSet.add(floor);
      }
    });
    return Array.from(floorsSet).sort((a, b) => a - b);
  };

  // Get floor occupancy details
  const getFloorOccupancy = (blockNumber: number, floorNumber: number) => {
    const occupiedUnits = new Set<string>();
    residents.forEach(resident => {
      const { block, floor } = getBlockAndFloor(resident.unit);
      if (block === blockNumber && floor === floorNumber) {
        // Extract unit number (e.g., "B1-101A" -> "101")
        const unitNumber = resident.unit.split('-')[1].slice(0, 3);
        occupiedUnits.add(unitNumber);
      }
    });
    
    // Assume 6 flats per floor (101A, 101B, 102A, 102B, 103A, 103B)
    const totalFlats = 6;
    const occupiedFlats = occupiedUnits.size;
    const emptyFlats = totalFlats - occupiedFlats;
    const residentCount = residents.filter(r => {
      const { block, floor } = getBlockAndFloor(r.unit);
      return block === blockNumber && floor === floorNumber;
    }).length;
    
    return {
      totalFlats,
      occupiedFlats,
      emptyFlats,
      residentCount
    };
  };

  // Get residents for selected block and floor
  const getResidentsInBlockFloor = (blockNumber: number, floorNumber: number) => {
    return residents.filter(resident => {
      const { block, floor } = getBlockAndFloor(resident.unit);
      return block === blockNumber && floor === floorNumber && 
             (resident.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              resident.unit.toLowerCase().includes(searchQuery.toLowerCase()));
    });
  };

  // Navigation functions
  const selectBlock = (blockNumber: number) => {
    setSelectedBlock(blockNumber);
    setCurrentView('floors');
    setSearchQuery(''); // Reset search when changing view
  };

  const selectFloor = (floorNumber: number) => {
    setSelectedFloor(floorNumber);
    setCurrentView('residents');
  };

  const goBackToBlocks = () => {
    setSelectedBlock(null);
    setSelectedFloor(null);
    setCurrentView('blocks');
    setSearchQuery('');
  };

  const goBackToFloors = () => {
    setSelectedFloor(null);
    setCurrentView('floors');
    setSearchQuery('');
  };

  const openResidentDetail = (resident: Resident) => {
    setSelectedResident(resident);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedResident(null);
  };

  const handleCallResident = (phoneNumber: string) => {
    // Direct redirect to phone dialer with number
    Linking.openURL(`tel:${phoneNumber}`).catch((err) => {
      Alert.alert('Error', 'Unable to make phone call. Please check if your device supports phone calls.');
      console.error('Failed to open phone dialer:', err);
    });
  };

  const renderHeader = () => {
    let title = 'Residents';
    if (currentView === 'floors' && selectedBlock) {
      title = `Block ${selectedBlock}`;
    } else if (currentView === 'residents' && selectedBlock && selectedFloor) {
      title = `Block ${selectedBlock} - Floor ${selectedFloor}`;
    }

    return (
      <LinearGradient
        colors={['#0077B6', '#00B4D8', '#90CAF9']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          {currentView !== 'blocks' && (
            <TouchableOpacity 
              style={styles.backButton}
              onPress={currentView === 'floors' ? goBackToBlocks : goBackToFloors}
            >
              <ArrowLeft color="#FFFFFF" size={24} />
            </TouchableOpacity>
          )}
          <Text style={styles.headerTitle}>{title}</Text>
          <TouchableOpacity style={styles.addButton}>
            <Plus color="#FFFFFF" size={24} />
          </TouchableOpacity>
        </View>
        
        {currentView === 'residents' && (
          <View style={styles.searchContainer}>
            <View style={styles.searchBox}>
              <Search color="#6B7280" size={20} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search residents..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#6B7280"
              />
            </View>
          </View>
        )}
      </LinearGradient>
    );
  };

  const renderBlocksView = () => (
    <ScrollView style={styles.content}>
      <View style={styles.blocksGrid}>
        {blocks.map((blockNumber) => (
          <TouchableOpacity
            key={blockNumber}
            style={styles.blockCard}
            onPress={() => selectBlock(blockNumber)}
          >
            <Building color="#0077B6" size={48} />
            <Text style={styles.blockTitle}>Block {blockNumber}</Text>
            <Text style={styles.blockSubtitle}>
              {getBlockResidentCount(blockNumber)} Residents
            </Text>
            <Text style={styles.blockFloors}>4 Floors</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );

  const renderFloorsView = () => {
    if (!selectedBlock) return null;
    const floors = getFloorsInBlock(selectedBlock);
    
    return (
      <ScrollView style={styles.content}>
        <View style={styles.floorsGrid}>
          {[1, 2, 3, 4].map((floorNumber) => {
            const hasResidents = floors.includes(floorNumber);
            const occupancy = getFloorOccupancy(selectedBlock, floorNumber);

            return (
              <TouchableOpacity
                key={floorNumber}
                style={[styles.floorCard, !hasResidents && styles.floorCardEmpty]}
                onPress={() => hasResidents && selectFloor(floorNumber)}
                disabled={!hasResidents}
              >
                <Text style={[styles.floorNumber, !hasResidents && styles.floorNumberEmpty]}>
                  {floorNumber}
                </Text>
                <Text style={[styles.floorTitle, !hasResidents && styles.floorTitleEmpty]}>
                  {floorNumber === 1 ? '1st Floor' : 
                   floorNumber === 2 ? '2nd Floor' : 
                   floorNumber === 3 ? '3rd Floor' : 
                   `${floorNumber}th Floor`}
                </Text>
                
                {hasResidents ? (
                  <View style={styles.occupancyInfo}>
                    <Text style={styles.floorSubtitle}>
                      {occupancy.residentCount} Residents
                    </Text>
                    <Text style={styles.floorOccupancy}>
                      {occupancy.occupiedFlats} Occupied • {occupancy.emptyFlats} Empty
                    </Text>
                    <Text style={styles.floorTotal}>
                      {occupancy.totalFlats} Total Flats
                    </Text>
                  </View>
                ) : (
                  <View style={styles.occupancyInfo}>
                    <Text style={styles.floorSubtitleEmpty}>No Residents</Text>
                    <Text style={styles.floorOccupancyEmpty}>
                      0 Occupied • 6 Empty
                    </Text>
                    <Text style={styles.floorTotalEmpty}>
                      6 Total Flats
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    );
  };

  const renderResidentsView = () => {
    if (!selectedBlock || !selectedFloor) return null;
    const residentsInFloor = getResidentsInBlockFloor(selectedBlock, selectedFloor);
    
    return (
      <ScrollView style={styles.content}>
        {residentsInFloor.map((resident) => (
          <TouchableOpacity 
            key={resident.id} 
            style={styles.residentCard}
            onPress={() => openResidentDetail(resident)}
          >
            <View style={styles.cardHeader}>
              <View style={styles.residentInfo}>
                <Image source={{ uri: resident.avatar }} style={styles.avatar} />
                <View style={styles.residentDetails}>
                  <Text style={styles.residentName}>{resident.name}</Text>
                  <Text style={styles.residentUnit}>Unit {resident.unit}</Text>
                  <Text style={styles.residentPhone}>{resident.phone}</Text>
                </View>
              </View>
            </View>
            
            <View style={styles.cardDetails}>
              <View style={styles.detailItem}>
                <Users color="#0077B6" size={16} />
                <Text style={styles.detailText}>{resident.familyMembers} Family</Text>
              </View>
              <View style={styles.detailItem}>
                <Car color="#0077B6" size={16} />
                <Text style={styles.detailText}>{resident.vehicles} Vehicles</Text>
              </View>
              <View style={styles.detailItem}>
                <Heart color="#0077B6" size={16} />
                <Text style={styles.detailText}>{resident.pets} Pets</Text>
              </View>
            </View>
            
            <View style={styles.cardActions}>
              <TouchableOpacity style={styles.deleteButton}>
                <Trash2 color="#EF4444" size={16} />
                <Text style={styles.deleteText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))}
        
        {residentsInFloor.length === 0 && (
          <View style={styles.emptyState}>
            <Users color="#9CA3AF" size={48} />
            <Text style={styles.emptyStateText}>No residents found</Text>
            <Text style={styles.emptyStateSubtext}>
              {searchQuery ? 'Try adjusting your search criteria' : 'This floor has no residents'}
            </Text>
          </View>
        )}
      </ScrollView>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#0077B6" />
          <Text style={{ marginTop: 16, color: '#6B7280' }}>Loading residents...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
          <Text style={{ color: '#EF4444', fontSize: 16, fontWeight: 'bold', marginBottom: 8 }}>Error</Text>
          <Text style={{ color: '#6B7280', textAlign: 'center' }}>{error}</Text>
          <TouchableOpacity 
            style={{ marginTop: 16, backgroundColor: '#0077B6', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 }}
            onPress={fetchResidents}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      
      {currentView === 'blocks' && renderBlocksView()}
      {currentView === 'floors' && renderFloorsView()}
      {currentView === 'residents' && renderResidentsView()}

      {/* Resident Detail Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Resident Details</Text>
              <TouchableOpacity onPress={closeModal}>
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>
            
            {selectedResident && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.profileSection}>
                  <Image source={{ uri: selectedResident.avatar }} style={styles.modalAvatar} />
                  <Text style={styles.modalName}>{selectedResident.name}</Text>
                  <Text style={styles.modalUnit}>Unit {selectedResident.unit}</Text>
                  
                  {/* Call Button positioned right after profile */}
                  <View style={styles.profileCallAction}>
                    <TouchableOpacity 
                      style={styles.callButton}
                      onPress={() => handleCallResident(selectedResident.phone)}
                      activeOpacity={0.7}
                    >
                      <Phone color="#FFFFFF" size={18} />
                      <Text style={styles.callButtonText}>Call Resident</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.sectionTitle}>Personal Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Phone:</Text>
                    <Text style={styles.detailValue}>{selectedResident.phone}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Email:</Text>
                    <Text style={styles.detailValue}>{selectedResident.email}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Join Date:</Text>
                    <Text style={styles.detailValue}>{selectedResident.joinDate}</Text>
                  </View>
                </View>
                
                <View style={styles.detailSection}>
                  <Text style={styles.sectionTitle}>Household Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Family Members:</Text>
                    <Text style={styles.detailValue}>{selectedResident.familyMembers}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Vehicles:</Text>
                    <Text style={styles.detailValue}>{selectedResident.vehicles}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Pets:</Text>
                    <Text style={styles.detailValue}>{selectedResident.pets}</Text>
                  </View>
                </View>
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
    paddingHorizontal: screenWidth * 0.05, // 5% of screen width
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    marginTop: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    flex: 1,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  addButton: {
    padding: 8,
  },
  searchContainer: {
    marginTop: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#1F2937',
  },
  content: {
    flex: 1,
    padding: screenWidth * 0.05, // 5% of screen width
  },
  
  // Blocks Grid Styles
  blocksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  blockCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  blockTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 12,
    marginBottom: 4,
  },
  blockSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  blockFloors: {
    fontSize: 12,
    color: '#9CA3AF',
  },

  // Floors Grid Styles
  floorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  floorCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  floorCardEmpty: {
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  floorNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#0077B6',
    marginBottom: 8,
  },
  floorNumberEmpty: {
    color: '#9CA3AF',
  },
  floorTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  floorTitleEmpty: {
    color: '#9CA3AF',
  },
  floorSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  floorSubtitleEmpty: {
    color: '#9CA3AF',
    marginBottom: 4,
  },
  occupancyInfo: {
    alignItems: 'center',
  },
  floorOccupancy: {
    fontSize: 12,
    color: '#0077B6',
    fontWeight: '500',
    marginBottom: 2,
  },
  floorOccupancyEmpty: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
    marginBottom: 2,
  },
  floorTotal: {
    fontSize: 10,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  floorTotalEmpty: {
    fontSize: 10,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 16,
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
  },

  residentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: screenWidth * 0.05, // 5% of screen width
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  residentInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  residentDetails: {
    flex: 1,
  },
  residentName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  residentUnit: {
    fontSize: 16,
    color: '#0077B6',
    fontWeight: '600',
    marginBottom: 2,
  },
  residentPhone: {
    fontSize: 14,
    color: '#6B7280',
  },

  cardDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    marginLeft: 6,
    fontSize: 14,
    color: '#6B7280',
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'center',
  },

  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    justifyContent: 'center',
  },
  deleteText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalBody: {
    padding: 20,
  },
  profileSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  profileCallAction: {
    marginTop: 16,
    alignItems: 'center',
  },
  modalAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 12,
  },
  modalName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  modalUnit: {
    fontSize: 16,
    color: '#0077B6',
    fontWeight: '600',
  },
  detailSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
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
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
    marginBottom: 8,
  },

  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0077B6',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    minWidth: 160,
    shadowColor: '#0077B6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  callButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },

  // Keep the old styles for backward compatibility if needed elsewhere
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#0077B6',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});