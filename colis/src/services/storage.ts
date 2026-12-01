import { Preferences } from "@capacitor/preferences";

export async function read<T>(cle: string, defaut: T, valide: (x: unknown) => x is T): Promise<T> {
    const result = await Preferences.get({key: cle});
    if(!result.value) {
        return defaut;
    }
    try {
        const data: unknown = JSON.parse(result.value);
        // return data as T;
        if(valide(data)) {
            return data;
        }
        return defaut;
    } catch (error) {
        return defaut;
    }
}

export async function write<T>(cle: string, valeur: T): Promise<void> {
    const json = JSON.stringify(valeur);
    return Preferences.set({key: cle, value: json});
}