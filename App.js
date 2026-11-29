import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, FlatList, Image, Keyboard, Pressable, ScrollView,
  Platform, StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const Stack = createNativeStackNavigator();
const api = 'https://www.themealdb.com/api/json/v1/1/';
const plum = '#43283f';
const paper = '#fcf8f2';
const rust = '#7e4526';
const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

function useMeals(path, attempt) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!path) return;
    let active = true;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(api + path, { signal: controller.signal });
        if (!response.ok) throw new Error('Request failed');

        const data = await response.json();
        if (data.meals !== null && !Array.isArray(data.meals)) {
          throw new Error('Invalid response');
        }

        if (active) setResult({ path, attempt, meals: data.meals || [] });
      } catch {
        if (active) setResult({ path, attempt, error: true });
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [path, attempt]);

  return result?.path === path && result?.attempt === attempt ? result : null;
}

function Button({ label, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.button, pressed && s.pressed]}
    >
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  );
}

function Feedback({ result, onRetry, empty }) {
  if (!result) {
    return <ActivityIndicator accessibilityLabel="Loading recipes" color={plum} />;
  }

  return (
    <View style={s.feedback}>
      <Text style={s.body}>
        {result.error ? 'Couldn’t load recipes. Check your connection.' : empty}
      </Text>
      {result.error && <Button label="Try again" onPress={onRetry} />}
    </View>
  );
}

function SearchScreen({ navigation }) {
  const [input, setInput] = useState('chicken');
  const [query, setQuery] = useState('chicken');
  const [attempt, setAttempt] = useState(0);
  const result = useMeals(query && 'search.php?s=' + encodeURIComponent(query), attempt);

  function search() {
    Keyboard.dismiss();
    setQuery(input.trim());
    setAttempt(value => value + 1);
  }

  const { width } = useWindowDimensions();
  const columns = width >= 960 ? 3 : width >= 600 ? 2 : 1;
  const meals = result?.meals || [];

  return (
    <SafeAreaView style={s.page}>
      <View style={s.frame}>
        <View style={s.masthead}>
          <Text accessibilityRole="header" style={s.brand}>Meal Finder</Text>
          <Text style={s.source}>TheMealDB</Text>
        </View>

        <View style={s.searchRow}>
          <TextInput
            accessibilityLabel="Meal name"
            placeholder="Search by meal name"
            placeholderTextColor="#736e61"
            value={input}
            onChangeText={setInput}
            keyboardType="default"
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={search}
            style={s.input}
          />
          <Button label="Search" onPress={search} />
        </View>

        <FlatList
          key={columns}
          numColumns={columns}
          data={meals}
          keyExtractor={item => item.idMeal}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.collection}
          columnWrapperStyle={columns > 1 ? s.gridRow : undefined}
          ListHeaderComponent={meals.length > 0 && (
            <View style={s.results}>
              <Text accessibilityRole="header" style={s.section}>Recipes</Text>
              <Text style={s.meta}>
                {meals.length} {meals.length === 1 ? 'result' : 'results'}
              </Text>
            </View>
          )}
          ListEmptyComponent={query ? (
            <Feedback
              result={result}
              onRetry={() => setAttempt(value => value + 1)}
              empty={'No recipes found for “' + query + '”. Try another name.'}
            />
          ) : (
            <Text style={s.body}>Enter a meal name to search.</Text>
          )}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={'Open ' + item.strMeal}
              style={({ pressed }) => [
                s.card,
                columns === 3 && s.third,
                columns === 2 && s.half,
                pressed && s.pressed,
              ]}
              onPress={() => navigation.navigate('Recipe', { mealId: item.idMeal })}
            >
              {item.strMealThumb && (
                <Image source={{ uri: item.strMealThumb }} style={s.thumb} />
              )}
              <View style={s.caption}>
                <Text style={s.category}>{mealMeta(item)}</Text>
                <Text style={s.name}>{item.strMeal}</Text>
              </View>
            </Pressable>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

function mealMeta(meal) {
  return [meal.strArea, meal.strCategory].filter(Boolean).join('  ·  ');
}

// Respect the publisher's step boundaries. Keep quantities such as 1.5 intact.
function cookingSteps(text = '') {
  const lines = (text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const marker = /^(?:step\s+\d+\b[.:)\s–—-]*|\d+[.)](?:\s+|$))/i;

  if (!lines.some(line => marker.test(line))) return lines;

  const steps = [];
  let current = [];

  for (const line of lines) {
    if (marker.test(line)) {
      if (current.length) steps.push(current.join('\n'));
      current = [];
    }

    const content = line.replace(marker, '').trim();
    if (content) current.push(content);
  }

  if (current.length) steps.push(current.join('\n'));
  return steps;
}

function RecipeScreen({ route }) {
  const [checked, setChecked] = useState({});
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 900 && fontScale < 1.5;
  const [attempt, setAttempt] = useState(0);
  const result = useMeals('lookup.php?i=' + encodeURIComponent(route.params.mealId), attempt);
  const meal = result?.meals?.[0];

  if (!meal) {
    return (
      <View style={s.page}>
        <Feedback
          result={result}
          onRetry={() => setAttempt(value => value + 1)}
          empty="This recipe is unavailable."
        />
      </View>
    );
  }

  const ingredients = [];
  for (let slot = 1; slot <= 20; slot++) {
    const name = meal['strIngredient' + slot]?.trim();
    const measure = meal['strMeasure' + slot]?.trim();
    if (name) ingredients.push({ name, measure });
  }

  function toggleIngredient(index) {
    setChecked(previous => ({ ...previous, [index]: !previous[index] }));
  }

  const steps = cookingSteps(meal.strInstructions);
  const checkedCount = ingredients.filter((_, index) => checked[index]).length;

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.page}>
      <ScrollView contentContainerStyle={s.recipe}>
        <Text style={s.category}>{mealMeta(meal)}</Text>
        <Text accessibilityRole="header" style={s.title}>{meal.strMeal}</Text>

        {meal.strMealThumb && (
          <Image source={{ uri: meal.strMealThumb }} style={s.hero} />
        )}

        <View style={[s.columns, wide && s.sideBySide]}>
          <View style={[s.pantry, wide && s.pantryWide]}>
            <Text accessibilityRole="header" style={s.section}>Ingredients</Text>
            <Text style={s.help}>Check off each ingredient as you prepare it.</Text>
            <Text accessibilityLiveRegion="polite" style={s.progress}>
              {checkedCount} of {ingredients.length} ready
            </Text>

            {ingredients.map(({ name, measure }, index) => (
              <View
                key={index}
                {...(Platform.OS === 'web' ? {
                  onKeyDown: event => {
                    if (event.key === ' ') {
                      event.preventDefault();
                      if (!event.repeat) toggleIngredient(index);
                    }
                  },
                } : {})}
              >
                <Pressable
                  accessibilityRole="checkbox"
                  aria-checked={!!checked[index]}
                  accessibilityState={{ checked: !!checked[index] }}
                  accessibilityLabel={[measure, name].filter(Boolean).join(' ')}
                  onPress={() => toggleIngredient(index)}
                  style={({ pressed }) => [s.ingredient, pressed && s.pressed]}
                >
                  <View style={[s.box, checked[index] && s.boxChecked]}>
                    {checked[index] && <Text style={s.tick}>✓</Text>}
                  </View>
                  <Text style={[s.body, s.ingredientName]}>
                    {!!measure && <Text style={s.measure}>{measure}  </Text>}
                    {name}
                  </Text>
                </Pressable>
              </View>
            ))}

            {!ingredients.length && <Text style={s.body}>No ingredients listed.</Text>}
          </View>

          <View style={[s.directions, wide && s.directionsWide]}>
            <Text accessibilityRole="header" style={s.section}>Cooking directions</Text>
            {steps.map((instruction, index) => (
              <View key={index} style={s.step}>
                <Text accessibilityRole="header" style={s.stepLabel}>Step {index + 1}</Text>
                <Text selectable style={s.body}>{instruction}</Text>
              </View>
            ))}
            {!steps.length && <Text style={s.body}>No cooking directions provided.</Text>}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: plum },
            headerTintColor: 'white',
          }}
        >
          <Stack.Screen
            name="Meals"
            component={SearchScreen}
            options={{ title: 'Meal Finder', headerShown: false }}
          />
          <Stack.Screen name="Recipe" component={RecipeScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: paper },
  frame: { flex: 1, width: '100%', maxWidth: 1100, alignSelf: 'center', paddingHorizontal: 20 },
  masthead: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap',
    marginTop: 14, paddingVertical: 23, paddingHorizontal: 22, gap: 10,
    backgroundColor: plum, borderRadius: 16,
  },
  brand: { flexShrink: 1, color: paper, fontFamily: serif, fontSize: 42, letterSpacing: -2 },
  source: { fontSize: 13, fontStyle: 'italic', fontFamily: serif, color: '#f4d4a7' },
  searchRow: { flexDirection: 'row', gap: 8, paddingVertical: 16 },
  input: {
    flex: 1, minWidth: 0, minHeight: 48, borderWidth: 1, borderColor: '#c5c1b3',
    borderRadius: 8, paddingHorizontal: 14, backgroundColor: '#fffdf8', color: plum, fontSize: 16,
  },
  button: {
    minHeight: 48, backgroundColor: plum, paddingHorizontal: 18,
    justifyContent: 'center', borderRadius: 8, alignSelf: 'flex-start',
  },
  buttonText: { color: 'white', fontWeight: '600', fontSize: 15 },
  pressed: { opacity: 0.78 },
  feedback: { paddingVertical: 20, gap: 14 },
  collection: { paddingBottom: 32 },
  results: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
    paddingTop: 6, paddingBottom: 12,
  },
  section: { color: plum, fontFamily: serif, fontSize: 28, letterSpacing: -0.7 },
  meta: { fontSize: 14, color: '#605e52' },
  gridRow: { justifyContent: 'flex-start', gap: '2%' },
  third: { width: '32%' },
  half: { width: '49%' },
  card: {
    width: '100%', borderWidth: 1, borderColor: '#d9d5c9', backgroundColor: '#fffdf8',
    borderRadius: 12, overflow: 'hidden', marginBottom: 18,
  },
  thumb: { width: '100%', aspectRatio: 1.85, backgroundColor: '#e7e0d1' },
  caption: { padding: 16, gap: 6 },
  category: {
    color: rust, fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase',
  },
  name: { fontSize: 25, lineHeight: 30, fontFamily: serif, color: plum },
  recipe: { width: '100%', maxWidth: 1000, alignSelf: 'center', padding: 22, paddingBottom: 48 },
  title: { fontSize: 40, fontFamily: serif, letterSpacing: -1.2, color: plum, marginVertical: 10 },
  hero: { width: '100%', aspectRatio: 2.2, maxHeight: 350, borderRadius: 16, marginBottom: 26 },
  columns: { gap: 26, alignItems: 'stretch' },
  sideBySide: { flexDirection: 'row', alignItems: 'flex-start' },
  pantry: { backgroundColor: '#f3e9df', borderRadius: 16, padding: 18 },
  pantryWide: { flex: 2 },
  directions: { gap: 6 },
  directionsWide: { flex: 3 },
  help: { color: '#5d4c54', fontSize: 16, lineHeight: 24, marginTop: 7 },
  progress: { color: plum, fontWeight: '700', fontSize: 15, marginVertical: 12 },
  ingredient: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52,
    paddingVertical: 10, borderTopWidth: 1, borderColor: '#d8c6be',
  },
  box: {
    width: 24, height: 24, borderWidth: 1.5, borderColor: '#795c70',
    borderRadius: 6, alignItems: 'center', justifyContent: 'center',
  },
  boxChecked: { backgroundColor: plum, borderColor: plum },
  tick: { color: 'white', fontSize: 16, lineHeight: 20, fontWeight: '700' },
  ingredientName: { flex: 1 },
  measure: { fontWeight: '700', color: plum },
  body: { color: '#332b30', fontSize: 18, lineHeight: 29 },
  step: { gap: 5, paddingVertical: 14, borderTopWidth: 1, borderColor: '#ded2c9' },
  stepLabel: { color: rust, fontSize: 15, fontWeight: '700' },
});