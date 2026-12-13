
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type Category = 'Frühstück' | 'Mittagessen' | 'Abendessen' | 'Snack';
type ItemType = 'food' | 'drink';
type Unit = 'g' | 'ml';
type Sex = 'female' | 'male' | 'unspecified';
type Activity = 'low' | 'moderate' | 'high';
type Goal = 'lose' | 'maintain' | 'gain';

type Profile = {
  age: string;
  sex: Sex;
  height: string;
  weight: string;
  activity: Activity;
  goal: Goal;
};

type Meal = {
  id: string;
  name: string;
  category: Category;
  itemType?: ItemType;
  quantity?: number;
  unit?: Unit;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  photoUri?: string;
  isFavorite?: boolean;
};

type FoodSearchProduct = {
  product_name?: string;
  brands?: string;
  quantity?: string;
  categories_tags?: string[];
  nutriments?: {
    [key: string]: number | string | undefined;
  };
};

const STORAGE_KEY = 'nutritrack_meals';
const PROFILE_STORAGE_KEY = 'nutritrack_profile';

const categories: Category[] = [
  'Frühstück',
  'Mittagessen',
  'Abendessen',
  'Snack',
];

const emptyProfile: Profile = {
  age: '',
  sex: 'unspecified',
  height: '',
  weight: '',
  activity: 'moderate',
  goal: 'maintain',
};

const parseNumber = (value: string): number => {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};

const getToday = () =>
  new Date().toLocaleDateString('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

export default function HomeScreen() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [profileSaved, setProfileSaved] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [mealName, setMealName] = useState('');
  const [mealCalories, setMealCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [category, setCategory] = useState<Category>('Frühstück');

  const [itemType, setItemType] = useState<ItemType>('food');
  const [quantity, setQuantity] = useState('100');

  const [mealPhoto, setMealPhoto] = useState<string | null>(null);
  const [photoConfirmed, setPhotoConfirmed] = useState(false);

  const [cameraPermission, requestCameraPermission] =
    useCameraPermissions();

  const [scannerVisible, setScannerVisible] = useState(false);
  const [barcodeScanned, setBarcodeScanned] = useState(false);
  const [isBarcodeProduct, setIsBarcodeProduct] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Neue Zustände für die Lebensmittelsuche
  const [foodSearchQuery, setFoodSearchQuery] = useState('');
  const [foodSearchResults, setFoodSearchResults] =
    useState<FoodSearchProduct[]>([]);
  const [foodSearchLoading, setFoodSearchLoading] = useState(false);

  // Bearbeiten und Favoriten
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const unit: Unit = itemType === 'food' ? 'g' : 'ml';

  // Mahlzeiten laden
  useEffect(() => {
    const loadMeals = async () => {
      try {
        const savedMeals = await AsyncStorage.getItem(STORAGE_KEY);

        if (savedMeals !== null) {
          const parsedMeals = JSON.parse(savedMeals);
          if (Array.isArray(parsedMeals)) setMeals(parsedMeals);
        }
      } catch (error) {
        console.log('Fehler beim Laden:', error);
      } finally {
        setIsLoaded(true);
      }
    };

    loadMeals();
  }, []);

  // Mahlzeiten speichern
  useEffect(() => {
    if (!isLoaded) return;

    const saveMeals = async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(meals));
      } catch (error) {
        console.log('Fehler beim Speichern:', error);
        Alert.alert(
          'Speicherfehler',
          'Deine Mahlzeiten konnten nicht gespeichert werden.'
        );
      }
    };

    saveMeals();
  }, [meals, isLoaded]);

  // Profil laden
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const savedProfile = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);

        if (savedProfile) {
          const parsedProfile = JSON.parse(savedProfile);
          setProfile({ ...emptyProfile, ...parsedProfile });
          setProfileSaved(true);
        }
      } catch (error) {
        console.log('Fehler beim Laden des Profils:', error);
      }
    };

    loadProfile();
  }, []);

  // Formular zurücksetzen
  const resetMealForm = () => {
    setMealName('');
    setMealCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setQuantity('100');
    setCategory('Frühstück');
    setItemType('food');
    setMealPhoto(null);
    setPhotoConfirmed(false);
    setIsBarcodeProduct(false);
    setEditingMealId(null);
    setFoodSearchQuery('');
    setFoodSearchResults([]);
  };

  // Gespeicherte Mahlzeit zum Bearbeiten laden
  const startEditMeal = (meal: Meal) => {
    setMealName(meal.name);
    setMealCalories(String(meal.calories));
    setProtein(String(meal.protein));
    setCarbs(String(meal.carbs));
    setFat(String(meal.fat));
    setCategory(meal.category);
    setItemType(meal.itemType ?? 'food');
    setQuantity(String(meal.quantity ?? 100));
    setMealPhoto(meal.photoUri ?? null);
    setPhotoConfirmed(Boolean(meal.photoUri));
    setIsBarcodeProduct(false);
    setEditingMealId(meal.id);
    setShowFavoritesOnly(false);

    Alert.alert(
      'Mahlzeit bearbeiten',
      'Die Mahlzeit wurde in das Formular geladen. Ändere die gewünschten Angaben und speichere sie anschließend.'
    );
  };

  // Favorit markieren oder Markierung entfernen
  const toggleFavorite = (id: string) => {
    setMeals((previous) =>
      previous.map((meal) =>
        meal.id === id
          ? { ...meal, isFavorite: !meal.isFavorite }
          : meal
      )
    );
  };

  // Profil speichern
  const saveProfile = async () => {
    const age = parseNumber(profile.age);
    const height = parseNumber(profile.height);
    const weight = parseNumber(profile.weight);

    if (
      age < 16 || age > 100 ||
      height < 100 || height > 250 ||
      weight < 30 || weight > 300
    ) {
      Alert.alert(
        'Angaben prüfen',
        'Bitte überprüfe Alter, Körpergröße und Gewicht.'
      );
      return;
    }

    try {
      await AsyncStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(profile)
      );

      setProfileSaved(true);
      setShowProfile(false);

      Alert.alert(
        'Profil gespeichert!',
        'Deine persönlichen Angaben wurden gespeichert.'
      );
    } catch (error) {
      Alert.alert('Fehler', 'Dein Profil konnte nicht gespeichert werden.');
    }
  };

  // NEU: Lebensmittel in der Open-Food-Facts-Datenbank suchen
  const searchFoodDatabase = async () => {
    const query = foodSearchQuery.trim();

    if (query.length < 2) {
      Alert.alert(
        'Suchbegriff fehlt',
        'Bitte gib mindestens zwei Buchstaben ein.'
      );
      return;
    }

    setFoodSearchLoading(true);
    setFoodSearchResults([]);

    try {
      const url =
        'https://world.openfoodfacts.org/cgi/search.pl' +
        `?search_terms=${encodeURIComponent(query)}` +
        '&search_simple=1&action=process&json=1&page_size=10' +
        '&fields=product_name,brands,nutriments,quantity,categories_tags';

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Die Datenbank ist momentan nicht erreichbar.');
      }

      const result = await response.json();
      const products: FoodSearchProduct[] = Array.isArray(result.products)
        ? result.products.filter(
            (product: FoodSearchProduct) =>
              product.product_name &&
              product.nutriments
          )
        : [];

      if (products.length === 0) {
        Alert.alert(
          'Keine Ergebnisse',
          'Wir haben leider keine passenden Lebensmittel gefunden. Versuche einen anderen Suchbegriff.'
        );
        return;
      }

      setFoodSearchResults(products);
    } catch (error) {
      console.log('Lebensmittelsuche:', error);
      Alert.alert(
        'Verbindungsfehler',
        'Die Lebensmittelsuche funktioniert gerade nicht. Bitte überprüfe deine Internetverbindung.'
      );
    } finally {
      setFoodSearchLoading(false);
    }
  };

  // NEU: Ausgewähltes Lebensmittel übernehmen
  const selectFoodProduct = (product: FoodSearchProduct) => {
    const nutrients = product.nutriments ?? {};

    const productName = [
      product.product_name,
      product.brands,
    ].filter(Boolean).join(' - ');

    const productQuantity = String(product.quantity || '').toLowerCase();

    const categoriesTags = Array.isArray(product.categories_tags)
      ? product.categories_tags.join(' ')
      : '';

    const looksLikeDrink =
      /\b(ml|cl|litre|liter|l)\b/.test(productQuantity) ||
      categoriesTags.includes('beverages') ||
      categoriesTags.includes('waters') ||
      categoriesTags.includes('drinks');

    const hasMlValues =
      nutrients['energy-kcal_100ml'] !== undefined;

    const selectedType: ItemType =
      looksLikeDrink && hasMlValues ? 'drink' : 'food';

    const selectedUnit: Unit =
      selectedType === 'drink' ? 'ml' : 'g';

    const kcal = Number(
      selectedType === 'drink'
        ? nutrients['energy-kcal_100ml']
        : nutrients['energy-kcal_100g']
    );

    const proteinValue = Number(
      selectedType === 'drink'
        ? nutrients.proteins_100ml
        : nutrients.proteins_100g
    );

    const carbsValue = Number(
      selectedType === 'drink'
        ? nutrients.carbohydrates_100ml
        : nutrients.carbohydrates_100g
    );

    const fatValue = Number(
      selectedType === 'drink'
        ? nutrients.fat_100ml
        : nutrients.fat_100g
    );

    if (!productName || !Number.isFinite(kcal) || kcal < 0) {
      Alert.alert(
        'Keine Nährwerte verfügbar',
        'Für dieses Lebensmittel fehlen leider die Kalorienangaben. Bitte wähle ein anderes Ergebnis.'
      );
      return;
    }

    setMealName(productName);
    setMealCalories(String(kcal));
    setProtein(String(Number.isFinite(proteinValue) ? proteinValue : 0));
    setCarbs(String(Number.isFinite(carbsValue) ? carbsValue : 0));
    setFat(String(Number.isFinite(fatValue) ? fatValue : 0));

    setItemType(selectedType);
    setQuantity('100');
    setIsBarcodeProduct(true);
    setCategory('Snack');

    setFoodSearchResults([]);
    setFoodSearchQuery('');

    Alert.alert(
      'Lebensmittel übernommen!',
      `${productName}\n\nDie Nährwerte gelten pro 100 ${selectedUnit}. Du kannst jetzt deine Portionsgröße eingeben.`
    );
  };

  // Barcode-Scanner öffnen
  const openScanner = async () => {
    if (!cameraPermission?.granted) {
      const permission = await requestCameraPermission();

      if (!permission.granted) {
        Alert.alert(
          'Kamerazugriff benötigt',
          'Bitte erlaube NutriTrack den Zugriff auf deine Kamera.'
        );
        return;
      }
    }

    setBarcodeScanned(false);
    setScannerVisible(true);
  };

  // Produktdaten über Barcode abrufen
  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (barcodeScanned || isSearching) return;

    setBarcodeScanned(true);
    setScannerVisible(false);
    setIsSearching(true);

    try {
      const url =
        `https://world.openfoodfacts.org/api/v2/product/` +
        `${encodeURIComponent(data)}.json?fields=product_name,brands,nutriments,quantity,categories_tags`;

      const response = await fetch(url);
      const result = await response.json();

      if (result.status !== 1 || !result.product) {
        Alert.alert(
          'Produkt nicht gefunden',
          'Dieses Produkt ist leider nicht in der Datenbank. Du kannst es manuell eintragen.',
          [{ text: 'Okay', onPress: () => setBarcodeScanned(false) }]
        );
        return;
      }

      const product = result.product;
      const nutrients = product.nutriments || {};

      const productName = [
        product.product_name,
        product.brands,
      ].filter(Boolean).join(' - ');

      const productQuantity = String(product.quantity || '').toLowerCase();

      const categoriesTags = Array.isArray(product.categories_tags)
        ? product.categories_tags.join(' ')
        : '';

      const looksLikeDrink =
        /\b(ml|cl|litre|liter|l)\b/.test(productQuantity) ||
        categoriesTags.includes('beverages') ||
        categoriesTags.includes('waters') ||
        categoriesTags.includes('drinks');

      const hasMlValues =
        nutrients['energy-kcal_100ml'] !== undefined;

      const selectedType: ItemType =
        looksLikeDrink && hasMlValues ? 'drink' : 'food';

      const selectedUnit: Unit =
        selectedType === 'drink' ? 'ml' : 'g';

      const kcal = Number(
        selectedType === 'drink'
          ? nutrients['energy-kcal_100ml']
          : nutrients['energy-kcal_100g']
      );

      const proteinValue = Number(
        selectedType === 'drink'
          ? nutrients.proteins_100ml
          : nutrients.proteins_100g
      );

      const carbsValue = Number(
        selectedType === 'drink'
          ? nutrients.carbohydrates_100ml
          : nutrients.carbohydrates_100g
      );

      const fatValue = Number(
        selectedType === 'drink'
          ? nutrients.fat_100ml
          : nutrients.fat_100g
      );

      if (!productName || !Number.isFinite(kcal) || kcal < 0) {
        Alert.alert(
          'Unvollständige Produktdaten',
          'Für dieses Produkt fehlen wichtige Nährwertangaben.'
        );
        setBarcodeScanned(false);
        return;
      }

      setMealName(productName);
      setMealCalories(String(kcal));
      setProtein(String(Number.isFinite(proteinValue) ? proteinValue : 0));
      setCarbs(String(Number.isFinite(carbsValue) ? carbsValue : 0));
      setFat(String(Number.isFinite(fatValue) ? fatValue : 0));

      setItemType(selectedType);
      setQuantity('100');
      setIsBarcodeProduct(true);
      setCategory('Snack');

      Alert.alert(
        'Produkt gefunden!',
        `${productName}\n\nDie Nährwerte wurden pro 100 ${selectedUnit} übernommen. Du kannst jetzt deine Portionsgröße eingeben.`
      );
    } catch (error) {
      console.log('Barcode-Fehler:', error);
      Alert.alert(
        'Verbindungsfehler',
        'Die Produktdaten konnten nicht abgerufen werden. Bitte versuche es erneut.'
      );
      setBarcodeScanned(false);
    } finally {
      setIsSearching(false);
    }
  };

  // Mahlzeit fotografieren
  const handleTakePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Kamerazugriff benötigt',
          'Bitte erlaube NutriTrack den Kamerazugriff.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setMealPhoto(result.assets[0].uri);
        setPhotoConfirmed(false);
      }
    } catch (error) {
      Alert.alert('Fehler', 'Die Kamera konnte nicht geöffnet werden.');
    }
  };

  // Mahlzeit hinzufügen oder aktualisieren
  const addMeal = () => {
    const name = mealName.trim();
    const calories = parseNumber(mealCalories);
    const enteredQuantity = parseNumber(quantity);

    if (!name) {
      Alert.alert('Angabe fehlt', 'Bitte gib einen Namen ein.');
      return;
    }

    if (!mealCalories.trim() || calories < 0) {
      Alert.alert('Ungültige Kalorien', 'Bitte prüfe deine Kalorienangabe.');
      return;
    }

    if (enteredQuantity <= 0) {
      Alert.alert(
        'Ungültige Menge',
        `Bitte gib eine Menge größer als 0 ${unit} ein.`
      );
      return;
    }

    const factor = isBarcodeProduct ? enteredQuantity / 100 : 1;

    const existingMeal = editingMealId
      ? meals.find((meal) => meal.id === editingMealId)
      : undefined;

    const savedMeal: Meal = {
      id: editingMealId ?? Date.now().toString(),
      name,
      category,
      itemType,
      quantity: enteredQuantity,
      unit,
      calories: calories * factor,
      protein: parseNumber(protein) * factor,
      carbs: parseNumber(carbs) * factor,
      fat: parseNumber(fat) * factor,
      photoUri: photoConfirmed ? mealPhoto ?? undefined : undefined,
      isFavorite: existingMeal?.isFavorite ?? false,
    };

    if (editingMealId) {
      setMeals((previous) =>
        previous.map((meal) =>
          meal.id === editingMealId ? savedMeal : meal
        )
      );

      Alert.alert(
        'Änderungen gespeichert!',
        'Deine Mahlzeit wurde erfolgreich aktualisiert.'
      );
    } else {
      setMeals((previous) => [...previous, savedMeal]);

      Alert.alert(
        'Gespeichert!',
        'Deine Mahlzeit wurde hinzugefügt.'
      );
    }

    resetMealForm();
  };

  // Mahlzeit löschen
  const deleteMeal = (id: string) => {
    Alert.alert(
      'Mahlzeit löschen?',
      'Möchtest du diese Mahlzeit wirklich entfernen?',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: () => {
            setMeals((previous) =>
              previous.filter((meal) => meal.id !== id)
            );

            if (editingMealId === id) {
              resetMealForm();
            }
          },
        },
      ]
    );
  };

  const favoriteCount = meals.filter((meal) => meal.isFavorite).length;

  const displayedMeals = showFavoritesOnly
    ? meals.filter((meal) => meal.isFavorite)
    : meals;

  // Tageswerte berechnen
  const totalCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);
  const totalProtein = meals.reduce((sum, meal) => sum + meal.protein, 0);
  const totalCarbs = meals.reduce((sum, meal) => sum + meal.carbs, 0);
  const totalFat = meals.reduce((sum, meal) => sum + meal.fat, 0);

  // Persönliche Ziele berechnen
  const validProfile =
    profileSaved &&
    parseNumber(profile.age) > 0 &&
    parseNumber(profile.height) > 0 &&
    parseNumber(profile.weight) > 0;

  const age = parseNumber(profile.age);
  const height = parseNumber(profile.height);
  const weight = parseNumber(profile.weight);

  const sexAdjustment =
    profile.sex === 'male' ? 5 :
    profile.sex === 'female' ? -161 : -78;

  const bmr = validProfile
    ? 10 * weight + 6.25 * height - 5 * age + sexAdjustment
    : 0;

  const activityFactor =
    profile.activity === 'low' ? 1.2 :
    profile.activity === 'high' ? 1.725 : 1.55;

  const goalAdjustment =
    profile.goal === 'lose' ? -300 :
    profile.goal === 'gain' ? 200 : 0;

  const calorieGoal = validProfile
    ? Math.round(bmr * activityFactor + goalAdjustment)
    : 2200;

  const targetProtein = validProfile
    ? Math.round(
        weight *
        (profile.goal === 'gain' ? 1.8 :
         profile.goal === 'lose' ? 1.6 : 1.4)
      )
    : 0;

  const targetFat = validProfile
    ? Math.round((calorieGoal * 0.28) / 9)
    : 0;

  const targetCarbs = validProfile
    ? Math.max(
        0,
        Math.round(
          (calorieGoal - targetProtein * 4 - targetFat * 9) / 4
        )
      )
    : 0;

  const calorieProgress = Math.min(totalCalories / calorieGoal, 1);

  const proteinProgress = validProfile
    ? Math.min(totalProtein / Math.max(targetProtein, 1), 1)
    : 0;

  const carbsProgress = validProfile
    ? Math.min(totalCarbs / Math.max(targetCarbs, 1), 1)
    : 0;

  const fatProgress = validProfile
    ? Math.min(totalFat / Math.max(targetFat, 1), 1)
    : 0;

  const remainingCalories = Math.max(
    0,
    calorieGoal - Math.round(totalCalories)
  );

  const caloriePercent = Math.round(
    (totalCalories / calorieGoal) * 100
  );

  const goalLabel =
    profile.goal === 'lose' ? 'Gewicht verlieren' :
    profile.goal === 'gain' ? 'Muskeln aufbauen' :
    'Gewicht halten';

  const MacroCard = ({
    emoji,
    label,
    value,
    target,
    progress,
    color,
  }: {
    emoji: string;
    label: string;
    value: number;
    target: number;
    progress: number;
    color: string;
  }) => (
    <View style={styles.macroCard}>
      <Text style={styles.macroEmoji}>{emoji}</Text>
      <Text style={styles.macroLabel}>{label}</Text>
      <Text style={styles.macroValue}>{Math.round(value)} g</Text>
      <Text style={styles.macroTarget}>
        {validProfile ? `von ${target} g` : 'Noch kein Ziel'}
      </Text>
      <View style={styles.macroProgressBackground}>
        <View
          style={[
            styles.macroProgressFill,
            { width: `${progress * 100}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );

  // Profil-Ansicht
  if (showProfile) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => setShowProfile(false)}>
            <Text style={styles.backButton}>← Zurück zum Dashboard</Text>
          </TouchableOpacity>

          <Text style={styles.greeting}>Mein Profil</Text>
          <Text style={styles.dateText}>
            Deine Angaben für persönliche Ernährungsempfehlungen
          </Text>

          <View style={styles.formCard}>
            <Text style={styles.fieldLabel}>Alter</Text>
            <TextInput
              style={styles.input}
              placeholder="z. B. 25"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              value={profile.age}
              onChangeText={(value) =>
                setProfile({ ...profile, age: value })
              }
            />

            <Text style={styles.fieldLabel}>Geschlecht</Text>
            <View style={styles.typeContainer}>
              {([
                ['male', 'Männlich'],
                ['female', 'Weiblich'],
                ['unspecified', 'Keine Angabe'],
              ] as const).map(([value, label]) => (
                <TouchableOpacity
                  key={value}
                  style={[
                    styles.profileOption,
                    profile.sex === value && styles.profileOptionActive,
                  ]}
                  onPress={() => setProfile({ ...profile, sex: value })}
                >
                  <Text
                    style={[
                      styles.profileOptionText,
                      profile.sex === value && styles.profileOptionTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Körpergröße (cm)</Text>
            <TextInput
              style={styles.input}
              placeholder="z. B. 180"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              value={profile.height}
              onChangeText={(value) =>
                setProfile({ ...profile, height: value })
              }
            />

            <Text style={styles.fieldLabel}>Aktuelles Gewicht (kg)</Text>
            <TextInput
              style={styles.input}
              placeholder="z. B. 80"
              placeholderTextColor="#9CA3AF"
              keyboardType="decimal-pad"
              value={profile.weight}
              onChangeText={(value) =>
                setProfile({ ...profile, weight: value })
              }
            />

            <Text style={styles.fieldLabel}>Wie aktiv bist du?</Text>
            {([
              ['low', 'Wenig Bewegung'],
              ['moderate', 'Mäßig aktiv'],
              ['high', 'Sehr aktiv'],
            ] as const).map(([value, label]) => (
              <TouchableOpacity
                key={value}
                style={[
                  styles.profileOption,
                  profile.activity === value && styles.profileOptionActive,
                ]}
                onPress={() => setProfile({ ...profile, activity: value })}
              >
                <Text
                  style={[
                    styles.profileOptionText,
                    profile.activity === value && styles.profileOptionTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.fieldLabel}>Dein Ziel</Text>
            {([
              ['lose', '⚖️ Gewicht verlieren'],
              ['maintain', '🌿 Gewicht halten'],
              ['gain', '💪 Muskeln aufbauen'],
            ] as const).map(([value, label]) => (
              <TouchableOpacity
                key={value}
                style={[
                  styles.profileOption,
                  profile.goal === value && styles.profileOptionActive,
                ]}
                onPress={() => setProfile({ ...profile, goal: value })}
              >
                <Text
                  style={[
                    styles.profileOptionText,
                    profile.goal === value && styles.profileOptionTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity style={styles.addButton} onPress={saveProfile}>
              <Text style={styles.addButtonText}>Profil speichern</Text>
            </TouchableOpacity>

            <Text style={styles.profileNote}>
              Deine Angaben werden auf diesem Gerät gespeichert. Die
              berechneten Ziele sind Schätzwerte und können individuell
              angepasst werden.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Scanner-Ansicht
  if (scannerVisible) {
    return (
      <SafeAreaView style={styles.scannerScreen}>
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'],
          }}
          onBarcodeScanned={
            barcodeScanned ? undefined : handleBarcodeScanned
          }
        />

        <View style={styles.scannerOverlay}>
          <Text style={styles.scannerTitle}>Produkt scannen</Text>
          <Text style={styles.scannerSubtitle}>
            Halte den Barcode in den markierten Bereich.
          </Text>

          <View style={styles.scanFrame}>
            <View style={styles.scanLine} />
          </View>

          <TouchableOpacity
            style={styles.closeScanner}
            onPress={() => setScannerVisible(false)}
          >
            <Text style={styles.closeScannerText}>Scanner schließen</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Kopfbereich */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>NutriTrack</Text>
            <Text style={styles.subtitle}>DEIN ERNÄHRUNGSBEGLEITER</Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => setShowProfile(true)}
          >
            <Text style={styles.profileEmoji}>👤</Text>
          </TouchableOpacity>
        </View>

        {/* Begrüßung */}
        <View style={styles.welcomeSection}>
          <View>
            <Text style={styles.greeting}>Hallo! 👋</Text>
            <Text style={styles.dateText}>{getToday()}</Text>
          </View>
          <View style={styles.welcomeIcon}>
            <Text style={styles.welcomeIconText}>🌱</Text>
          </View>
        </View>

        {/* Persönliches Ziel */}
        {validProfile && (
          <View style={styles.goalBanner}>
            <Text style={styles.goalBannerIcon}>🎯</Text>
            <View style={styles.goalBannerContent}>
              <Text style={styles.goalBannerTitle}>DEIN PERSÖNLICHES ZIEL</Text>
              <Text style={styles.goalBannerText}>{goalLabel}</Text>
            </View>
            <TouchableOpacity onPress={() => setShowProfile(true)}>
              <Text style={styles.editGoal}>Ändern</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Kalorienkarte */}
        <View style={styles.calorieCard}>
          <View style={styles.calorieCardHeader}>
            <View>
              <Text style={styles.cardLabel}>Kalorienübersicht</Text>
              <Text style={styles.cardSubLabel}>Dein Ernährungsziel</Text>
            </View>
            <View style={styles.calorieIcon}>
              <Text style={styles.calorieIconText}>🔥</Text>
            </View>
          </View>

          <View style={styles.calorieRow}>
            <Text style={styles.calorieNumber}>
              {Math.round(totalCalories).toLocaleString('de-DE')}
            </Text>
            <Text style={styles.calorieGoal}>
              / {calorieGoal.toLocaleString('de-DE')} kcal
            </Text>
          </View>

          <View style={styles.progressBackground}>
            <View
              style={[
                styles.progressFill,
                { width: `${calorieProgress * 100}%` },
              ]}
            />
          </View>

          <View style={styles.calorieFooter}>
            <View>
              <Text style={styles.remainingText}>
                {remainingCalories.toLocaleString('de-DE')} kcal
              </Text>
              <Text style={styles.remainingSubtext}>noch verfügbar</Text>
            </View>
            <Text style={styles.percentText}>{caloriePercent} %</Text>
          </View>

          {!validProfile && (
            <TouchableOpacity
              style={styles.profileReminder}
              onPress={() => setShowProfile(true)}
            >
              <Text style={styles.profileReminderText}>
                ✨ Richte dein Profil ein und erhalte ein persönliches Kalorienziel.
              </Text>
              <Text style={styles.profileReminderLink}>
                Profil einrichten →
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Makronährstoffe */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Deine Makros</Text>
            <Text style={styles.sectionSubtitle}>
              Nährstoffe auf einen Blick
            </Text>
          </View>
          <Text style={styles.sectionEmoji}>🥗</Text>
        </View>

        <View style={styles.macroGrid}>
          <MacroCard
            emoji="🥩"
            label="Protein"
            value={totalProtein}
            target={targetProtein}
            progress={proteinProgress}
            color="#D58C70"
          />
          <MacroCard
            emoji="🍞"
            label="Kohlenhydrate"
            value={totalCarbs}
            target={targetCarbs}
            progress={carbsProgress}
            color="#D8B45F"
          />
          <MacroCard
            emoji="🥑"
            label="Fett"
            value={totalFat}
            target={targetFat}
            progress={fatProgress}
            color="#79A98A"
          />
        </View>

        {/* Mahlzeit hinzufügen oder bearbeiten */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              {editingMealId ? 'Mahlzeit bearbeiten' : 'Mahlzeit hinzufügen'}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {editingMealId
                ? 'Ändere die Angaben und speichere sie'
                : 'Erfasse deine nächste Mahlzeit'}
            </Text>
          </View>
          <Text style={styles.sectionEmoji}>🍽️</Text>
        </View>

        <View style={styles.formCard}>
          {/* NEU: Lebensmittelsuche */}
          <View style={styles.foodSearchCard}>
            <Text style={styles.foodSearchTitle}>🔎 Lebensmittel suchen</Text>
            <Text style={styles.foodSearchDescription}>
              Suche nach Lebensmitteln und übernimm ihre Nährwerte automatisch.
            </Text>

            <View style={styles.foodSearchRow}>
              <TextInput
                style={styles.foodSearchInput}
                placeholder="z. B. Banane, Haferflocken ..."
                placeholderTextColor="#9CA3AF"
                value={foodSearchQuery}
                onChangeText={setFoodSearchQuery}
                onSubmitEditing={searchFoodDatabase}
                returnKeyType="search"
              />

              <TouchableOpacity
                style={[
                  styles.foodSearchButton,
                  foodSearchLoading && styles.disabledButton,
                ]}
                onPress={searchFoodDatabase}
                disabled={foodSearchLoading}
              >
                <Text style={styles.foodSearchButtonText}>Suchen</Text>
              </TouchableOpacity>
            </View>

            {foodSearchLoading && (
              <View style={styles.foodLoading}>
                <ActivityIndicator size="small" color="#237A4B" />
                <Text style={styles.foodLoadingText}>
                  Lebensmittel werden gesucht ...
                </Text>
              </View>
            )}

            {foodSearchResults.length > 0 && (
              <View style={styles.foodResults}>
                <Text style={styles.foodResultsTitle}>
                  Suchergebnisse – wähle ein Lebensmittel:
                </Text>

                {foodSearchResults.map((product, index) => {
                  const kcal = Number(
                    product.nutriments?.['energy-kcal_100g'] ??
                    product.nutriments?.['energy-kcal_100ml'] ??
                    0
                  );

                  return (
                    <TouchableOpacity
                      key={`${product.product_name}-${index}`}
                      style={styles.foodResultItem}
                      onPress={() => selectFoodProduct(product)}
                    >
                      <View style={styles.foodResultInfo}>
                        <Text style={styles.foodResultName}>
                          {product.product_name}
                        </Text>
                        {!!product.brands && (
                          <Text style={styles.foodResultBrand}>
                            {product.brands}
                          </Text>
                        )}
                        <Text style={styles.foodResultCalories}>
                          {Number.isFinite(kcal) ? Math.round(kcal) : 0} kcal
                          {' '}pro 100 g/ml
                        </Text>
                      </View>
                      <Text style={styles.foodResultArrow}>＋</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <Text style={styles.foodSearchNote}>
              Die Daten stammen aus Open Food Facts. Angaben können je nach
              Produkt unvollständig sein.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.barcodeButton}
            onPress={openScanner}
          >
            <Text style={styles.barcodeButtonText}>
              ▦  Produkt mit Barcode scannen
            </Text>
          </TouchableOpacity>

          {isSearching && (
            <Text style={styles.searchingText}>
              Produktdaten werden gesucht ...
            </Text>
          )}

          <Text style={styles.fieldLabel}>Kategorie</Text>

          <View style={styles.categoryContainer}>
            {categories.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.categoryButton,
                  category === item && styles.categoryButtonActive,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === item && styles.categoryTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Was möchtest du eintragen?</Text>

          <View style={styles.typeContainer}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                itemType === 'food' && styles.typeButtonActive,
              ]}
              onPress={() => {
                setItemType('food');
                setIsBarcodeProduct(false);
              }}
            >
              <Text
                style={[
                  styles.typeButtonText,
                  itemType === 'food' && styles.typeButtonTextActive,
                ]}
              >
                🍎 Essen
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeButton,
                itemType === 'drink' && styles.typeButtonActive,
              ]}
              onPress={() => {
                setItemType('drink');
                setIsBarcodeProduct(false);
              }}
            >
              <Text
                style={[
                  styles.typeButtonText,
                  itemType === 'drink' && styles.typeButtonTextActive,
                ]}
              >
                🥤 Getränk
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.fieldLabel}>Name der Mahlzeit</Text>
          <TextInput
            style={styles.input}
            placeholder="z. B. Haferflocken oder Wasser"
            placeholderTextColor="#9CA3AF"
            value={mealName}
            onChangeText={(value) => {
              setMealName(value);
              setIsBarcodeProduct(false);
            }}
          />

          <Text style={styles.fieldLabel}>Menge ({unit})</Text>
          <TextInput
            style={styles.input}
            placeholder={itemType === 'food' ? 'z. B. 150 g' : 'z. B. 500 ml'}
            placeholderTextColor="#9CA3AF"
            keyboardType="decimal-pad"
            value={quantity}
            onChangeText={setQuantity}
          />

          {isBarcodeProduct && (
            <View style={styles.portionBox}>
              <Text style={styles.portionHint}>
                Die Produktwerte gelten pro 100 {unit} und werden automatisch
                auf deine eingegebene Menge umgerechnet.
              </Text>
            </View>
          )}

          <Text style={styles.fieldLabel}>Kalorien (kcal)</Text>
          <TextInput
            style={styles.input}
            placeholder="z. B. 450"
            placeholderTextColor="#9CA3AF"
            keyboardType="decimal-pad"
            value={mealCalories}
            onChangeText={(value) => {
              setMealCalories(value);
              setIsBarcodeProduct(false);
            }}
          />

          <Text style={styles.fieldLabel}>Nährwerte (optional)</Text>

          <View style={styles.inputRow}>
            <View style={styles.smallInputContainer}>
              <Text style={styles.smallInputLabel}>Protein (g)</Text>
              <TextInput
                style={styles.smallInput}
                placeholder="0"
                keyboardType="decimal-pad"
                value={protein}
                onChangeText={(value) => {
                  setProtein(value);
                  setIsBarcodeProduct(false);
                }}
              />
            </View>

            <View style={styles.smallInputContainer}>
              <Text style={styles.smallInputLabel}>Kohlenhydrate (g)</Text>
              <TextInput
                style={styles.smallInput}
                placeholder="0"
                keyboardType="decimal-pad"
                value={carbs}
                onChangeText={(value) => {
                  setCarbs(value);
                  setIsBarcodeProduct(false);
                }}
              />
            </View>

            <View style={styles.smallInputContainer}>
              <Text style={styles.smallInputLabel}>Fett (g)</Text>
              <TextInput
                style={styles.smallInput}
                placeholder="0"
                keyboardType="decimal-pad"
                value={fat}
                onChangeText={(value) => {
                  setFat(value);
                  setIsBarcodeProduct(false);
                }}
              />
            </View>
          </View>

          <TouchableOpacity
            style={styles.photoButton}
            onPress={handleTakePhoto}
          >
            <Text style={styles.photoButtonText}>
              📸 Mahlzeit fotografieren
            </Text>
          </TouchableOpacity>

          {mealPhoto && (
            <View style={styles.photoContainer}>
              <Image
                source={{ uri: mealPhoto }}
                style={styles.mealPhoto}
              />

              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  photoConfirmed && styles.confirmButtonActive,
                ]}
                onPress={() => {
                  setPhotoConfirmed(true);
                  Alert.alert(
                    'Foto übernommen',
                    'Das Foto wird mit deiner Mahlzeit gespeichert.'
                  );
                }}
              >
                <Text style={styles.confirmButtonText}>
                  {photoConfirmed ? '✓ Foto übernommen' : 'Foto übernehmen'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setMealPhoto(null);
                  setPhotoConfirmed(false);
                }}
              >
                <Text style={styles.removePhotoText}>Foto entfernen</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity style={styles.addButton} onPress={addMeal}>
            <Text style={styles.addButtonText}>
              {editingMealId ? 'Änderungen speichern' : '+ Mahlzeit speichern'}
            </Text>
          </TouchableOpacity>

          {editingMealId && (
            <TouchableOpacity
              style={styles.cancelEditButton}
              onPress={resetMealForm}
            >
              <Text style={styles.cancelEditText}>Bearbeiten abbrechen</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Mahlzeitenübersicht */}
        <View style={styles.mealHeader}>
          <View>
            <Text style={styles.sectionTitle}>Deine Mahlzeiten</Text>
            <Text style={styles.sectionSubtitle}>
              Deine erfassten Einträge
            </Text>
          </View>
          <View style={styles.mealCountBadge}>
            <Text style={styles.mealCount}>{displayedMeals.length}</Text>
          </View>
        </View>

        {/* Filter */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              !showFavoritesOnly && styles.filterButtonActive,
            ]}
            onPress={() => setShowFavoritesOnly(false)}
          >
            <Text
              style={[
                styles.filterText,
                !showFavoritesOnly && styles.filterTextActive,
              ]}
            >
              Alle ({meals.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterButton,
              showFavoritesOnly && styles.filterButtonActive,
            ]}
            onPress={() => setShowFavoritesOnly(true)}
          >
            <Text
              style={[
                styles.filterText,
                showFavoritesOnly && styles.filterTextActive,
              ]}
            >
              ★ Favoriten ({favoriteCount})
            </Text>
          </TouchableOpacity>
        </View>

        {displayedMeals.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>
              {showFavoritesOnly ? '⭐' : '🍽️'}
            </Text>
            <Text style={styles.emptyTitle}>
              {showFavoritesOnly
                ? 'Noch keine Favoriten'
                : 'Noch keine Mahlzeiten'}
            </Text>
            <Text style={styles.emptyText}>
              {showFavoritesOnly
                ? 'Markiere eine Mahlzeit mit dem Stern, damit sie hier erscheint.'
                : 'Füge deine erste Mahlzeit hinzu. Sie erscheint anschließend hier.'}
            </Text>
          </View>
        ) : (
          displayedMeals.map((meal) => (
            <View key={meal.id} style={styles.mealCard}>
              {meal.photoUri && (
                <Image
                  source={{ uri: meal.photoUri }}
                  style={styles.savedMealPhoto}
                />
              )}

              <View style={styles.mealInfo}>
                <Text style={styles.mealCategory}>{meal.category}</Text>
                <Text style={styles.mealName}>{meal.name}</Text>
                <Text style={styles.mealMacros}>
                  {meal.itemType === 'drink' ? '🥤' : '🍎'}{' '}
                  {meal.quantity ?? 100} {meal.unit ?? 'g'}
                </Text>
                <Text style={styles.mealMacros}>
                  P {meal.protein.toFixed(1)} g · KH {meal.carbs.toFixed(1)} g · F {meal.fat.toFixed(1)} g
                </Text>
              </View>

              <View style={styles.mealRight}>
                <Text style={styles.mealCalories}>
                  {Math.round(meal.calories)} kcal
                </Text>

                <TouchableOpacity onPress={() => toggleFavorite(meal.id)}>
                  <Text
                    style={[
                      styles.favoriteText,
                      meal.isFavorite && styles.favoriteActive,
                    ]}
                  >
                    {meal.isFavorite ? '★ Favorit' : '☆ Favorit'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => startEditMeal(meal)}>
                  <Text style={styles.editMealText}>Bearbeiten</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => deleteMeal(meal.id)}>
                  <Text style={styles.deleteText}>Löschen</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <Text style={styles.footerText}>
          NutriTrack · Schritt für Schritt zu deinen Zielen 🌱
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F8F5',
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 45,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 27,
  },
  logo: {
    fontSize: 29,
    fontWeight: '900',
    color: '#237A4B',
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 9,
    color: '#8A978D',
    marginTop: 4,
    letterSpacing: 1.4,
    fontWeight: '700',
  },
  profileButton: {
    width: 46,
    height: 46,
    backgroundColor: '#E4F1E7',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileEmoji: {
    fontSize: 22,
  },
  welcomeSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 19,
  },
  greeting: {
    fontSize: 27,
    fontWeight: '900',
    color: '#1D3025',
    letterSpacing: -0.7,
  },
  dateText: {
    color: '#87938A',
    marginTop: 5,
    fontSize: 13,
  },
  welcomeIcon: {
    width: 49,
    height: 49,
    borderRadius: 17,
    backgroundColor: '#E4F1E7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeIconText: {
    fontSize: 25,
  },
  goalBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 15,
    marginBottom: 17,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9EFEA',
  },
  goalBannerIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  goalBannerContent: {
    flex: 1,
  },
  goalBannerTitle: {
    color: '#89958B',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  goalBannerText: {
    color: '#26372C',
    fontWeight: '800',
    fontSize: 14,
    marginTop: 4,
  },
  editGoal: {
    color: '#237A4B',
    fontSize: 12,
    fontWeight: '800',
  },
  calorieCard: {
    backgroundColor: '#237A4B',
    borderRadius: 25,
    padding: 22,
    marginBottom: 29,
    shadowColor: '#174D30',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.13,
    shadowRadius: 13,
    elevation: 5,
  },
  calorieCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLabel: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  cardSubLabel: {
    color: '#D9F0DF',
    fontSize: 12,
    marginTop: 5,
  },
  calorieIcon: {
    width: 43,
    height: 43,
    backgroundColor: '#438B5D',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calorieIconText: {
    fontSize: 22,
  },
  calorieRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 22,
    marginBottom: 17,
  },
  calorieNumber: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -1.5,
  },
  calorieGoal: {
    color: '#D9F0DF',
    fontSize: 13,
    marginLeft: 8,
  },
  progressBackground: {
    height: 11,
    backgroundColor: '#55966F',
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  calorieFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
  },
  remainingText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  remainingSubtext: {
    color: '#D9F0DF',
    fontSize: 10,
    marginTop: 2,
  },
  percentText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  profileReminder: {
    backgroundColor: '#438B5D',
    padding: 13,
    borderRadius: 13,
    marginTop: 18,
  },
  profileReminderText: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 17,
  },
  profileReminderLink: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 7,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#24352A',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: '#89958B',
    marginTop: 4,
  },
  sectionEmoji: {
    fontSize: 24,
  },
  macroGrid: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 30,
  },
  macroCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EAEFEA',
  },
  macroEmoji: {
    fontSize: 20,
    marginBottom: 9,
  },
  macroLabel: {
    fontSize: 10,
    color: '#7D8A80',
    fontWeight: '700',
  },
  macroValue: {
    fontSize: 17,
    color: '#26372C',
    fontWeight: '900',
    marginTop: 5,
  },
  macroTarget: {
    color: '#9AA59C',
    fontSize: 9,
    marginTop: 3,
    marginBottom: 10,
  },
  macroProgressBackground: {
    height: 6,
    backgroundColor: '#EDF1ED',
    borderRadius: 10,
    overflow: 'hidden',
  },
  macroProgressFill: {
    height: 6,
    borderRadius: 10,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 21,
    marginBottom: 29,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#EAEFEA',
  },

  // Neue Styles für die Lebensmittelsuche
  foodSearchCard: {
    backgroundColor: '#F3F8F3',
    borderRadius: 15,
    padding: 13,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#DCEBDD',
  },
  foodSearchTitle: {
    color: '#237A4B',
    fontSize: 15,
    fontWeight: '900',
  },
  foodSearchDescription: {
    color: '#78847B',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
    marginBottom: 11,
  },
  foodSearchRow: {
    flexDirection: 'row',
    gap: 7,
  },
  foodSearchInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 12,
    fontSize: 12,
    color: '#24352A',
    borderWidth: 1,
    borderColor: '#E1E9E1',
  },
  foodSearchButton: {
    backgroundColor: '#237A4B',
    paddingHorizontal: 13,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  foodSearchButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  disabledButton: {
    opacity: 0.5,
  },
  foodLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
  },
  foodLoadingText: {
    color: '#237A4B',
    fontSize: 11,
  },
  foodResults: {
    marginTop: 12,
  },
  foodResultsTitle: {
    color: '#425248',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 7,
  },
  foodResultItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 11,
    marginBottom: 7,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E4ECE4',
  },
  foodResultInfo: {
    flex: 1,
  },
  foodResultName: {
    color: '#26372C',
    fontSize: 13,
    fontWeight: '800',
  },
  foodResultBrand: {
    color: '#89958B',
    fontSize: 10,
    marginTop: 3,
  },
  foodResultCalories: {
    color: '#237A4B',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 5,
  },
  foodResultArrow: {
    color: '#237A4B',
    fontSize: 23,
    fontWeight: '700',
    paddingHorizontal: 5,
  },
  foodSearchNote: {
    color: '#929D94',
    fontSize: 9,
    lineHeight: 14,
    marginTop: 8,
  },

  barcodeButton: {
    backgroundColor: '#237A4B',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  barcodeButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  searchingText: {
    textAlign: 'center',
    color: '#237A4B',
    marginVertical: 10,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#425248',
    marginBottom: 9,
    marginTop: 12,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  categoryButton: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: '#F0F3F0',
    borderRadius: 10,
  },
  categoryButtonActive: {
    backgroundColor: '#237A4B',
  },
  categoryText: {
    fontSize: 11,
    color: '#59665D',
    fontWeight: '600',
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  typeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    flex: 1,
    padding: 14,
    backgroundColor: '#F0F3F0',
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EDE8',
  },
  typeButtonActive: {
    backgroundColor: '#E2F2E6',
    borderColor: '#237A4B',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#59665D',
  },
  typeButtonTextActive: {
    color: '#237A4B',
  },
  profileOption: {
    backgroundColor: '#F0F3F0',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E8EDE8',
  },
  profileOptionActive: {
    backgroundColor: '#E2F2E6',
    borderColor: '#237A4B',
  },
  profileOptionText: {
    color: '#59665D',
    fontSize: 14,
    fontWeight: '600',
  },
  profileOptionTextActive: {
    color: '#237A4B',
  },
  profileNote: {
    color: '#849087',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 15,
  },
  input: {
    backgroundColor: '#F6F8F6',
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 13,
    fontSize: 14,
    color: '#24352A',
    borderWidth: 1,
    borderColor: '#E8EDE8',
  },
  portionBox: {
    backgroundColor: '#EFF7F0',
    padding: 12,
    borderRadius: 12,
    marginTop: 12,
  },
  portionHint: {
    color: '#65766A',
    fontSize: 11,
    lineHeight: 17,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  smallInputContainer: {
    flex: 1,
  },
  smallInputLabel: {
    fontSize: 10,
    color: '#78847B',
    marginBottom: 6,
  },
  smallInput: {
    backgroundColor: '#F6F8F6',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 12,
    fontSize: 14,
    color: '#24352A',
    borderWidth: 1,
    borderColor: '#E8EDE8',
  },
  photoButton: {
    backgroundColor: '#EAF4EC',
    borderRadius: 13,
    padding: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  photoButtonText: {
    color: '#237A4B',
    fontWeight: '700',
    fontSize: 14,
  },
  photoContainer: {
    alignItems: 'center',
    marginTop: 15,
  },
  mealPhoto: {
    width: '100%',
    height: 190,
    borderRadius: 14,
  },
  confirmButton: {
    backgroundColor: '#EAF4EC',
    padding: 12,
    borderRadius: 10,
    marginTop: 10,
    width: '100%',
    alignItems: 'center',
  },
  confirmButtonActive: {
    backgroundColor: '#237A4B',
  },
  confirmButtonText: {
    color: '#237A4B',
    fontWeight: '700',
  },
  removePhotoText: {
    color: '#B45B5B',
    marginTop: 10,
    fontSize: 12,
  },
  addButton: {
    backgroundColor: '#237A4B',
    padding: 16,
    borderRadius: 13,
    alignItems: 'center',
    marginTop: 20,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  cancelEditButton: {
    backgroundColor: '#F0F3F0',
    padding: 14,
    borderRadius: 13,
    alignItems: 'center',
    marginTop: 10,
  },
  cancelEditText: {
    color: '#59665D',
    fontSize: 14,
    fontWeight: '700',
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  mealCountBadge: {
    backgroundColor: '#E2F2E6',
    minWidth: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealCount: {
    color: '#237A4B',
    fontSize: 13,
    fontWeight: '800',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 14,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#EDEFED',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5EAE5',
  },
  filterButtonActive: {
    backgroundColor: '#237A4B',
    borderColor: '#237A4B',
  },
  filterText: {
    color: '#59665D',
    fontWeight: '700',
    fontSize: 12,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 25,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EAEFEA',
  },
  emptyEmoji: {
    fontSize: 35,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#26372C',
  },
  emptyText: {
    color: '#849087',
    textAlign: 'center',
    fontSize: 13,
    marginTop: 7,
    lineHeight: 19,
  },
  mealCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#EAEFEA',
  },
  savedMealPhoto: {
    width: 55,
    height: 55,
    borderRadius: 10,
  },
  mealInfo: {
    flex: 1,
  },
  mealCategory: {
    color: '#237A4B',
    fontSize: 11,
    fontWeight: '700',
  },
  mealName: {
    color: '#26372C',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 3,
  },
  mealMacros: {
    color: '#849087',
    fontSize: 10,
    marginTop: 5,
  },
  mealRight: {
    alignItems: 'flex-end',
  },
  mealCalories: {
    color: '#26372C',
    fontWeight: '800',
    fontSize: 13,
  },
  favoriteText: {
    color: '#849087',
    fontSize: 11,
    marginTop: 8,
    fontWeight: '700',
  },
  favoriteActive: {
    color: '#D49A28',
  },
  editMealText: {
    color: '#237A4B',
    fontSize: 11,
    marginTop: 8,
    fontWeight: '700',
  },
  deleteText: {
    color: '#B45B5B',
    fontSize: 11,
    marginTop: 8,
  },
  footerText: {
    color: '#9AA59C',
    textAlign: 'center',
    fontSize: 11,
    marginTop: 30,
  },
  backButton: {
    color: '#237A4B',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 25,
    marginTop: 10,
  },
  scannerScreen: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    paddingTop: 65,
    paddingHorizontal: 25,
  },
  scannerTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
  },
  scannerSubtitle: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
  },
  scanFrame: {
    width: '90%',
    height: 180,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 18,
    marginTop: 100,
    justifyContent: 'center',
  },
  scanLine: {
    height: 2,
    backgroundColor: '#39D477',
    width: '100%',
  },
  closeScanner: {
    position: 'absolute',
    bottom: 55,
    backgroundColor: '#FFFFFF',
    paddingVertical: 15,
    paddingHorizontal: 35,
    borderRadius: 30,
  },
  closeScannerText: {
    color: '#237A4B',
    fontSize: 15,
    fontWeight: '800',
  },
});
